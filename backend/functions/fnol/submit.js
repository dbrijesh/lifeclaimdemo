const {
  buildResponse,
  buildErrorResponse,
  putItem,
  publishEvent,
  generateId,
  getTimestamp,
  isValidEmail,
  isValidPhone,
  ClaimStatus,
  getUserFromEvent,
  generateUploadUrl,
} = require('/opt/nodejs/utils');

/**
 * Lambda handler for FNOL submission
 * Creates a new insurance claim and claimant record
 */
exports.handler = async (event) => {
  console.log('FNOL Submission Event:', JSON.stringify(event, null, 2));

  try {
    // Parse request body
    const body = JSON.parse(event.body);

    // Get user from Cognito (if authenticated)
    const user = getUserFromEvent(event);

    // Validate required fields
    const validationError = validateFNOLSubmission(body);
    if (validationError) {
      return buildErrorResponse(400, validationError);
    }

    // Generate IDs
    const claimId = generateId();
    const claimantId = body.claimantId || generateId();
    const timestamp = getTimestamp();

    // Create claimant record (if new)
    if (!body.claimantId) {
      const claimant = {
        claimantId,
        firstName: body.claimant.firstName,
        lastName: body.claimant.lastName,
        email: body.claimant.email,
        phone: body.claimant.phone,
        dateOfBirth: body.claimant.dateOfBirth,
        address: body.claimant.address,
        createdAt: timestamp,
        updatedAt: timestamp,
      };

      await putItem(process.env.CLAIMANTS_TABLE, claimant);
    }

    // Handle document uploads if provided
    const documents = [];
    const uploadUrls = [];

    if (body.documents && Array.isArray(body.documents) && body.documents.length > 0) {
      for (const doc of body.documents) {
        const documentId = generateId();
        const s3Key = `claims/${claimId}/documents/${documentId}-${doc.fileName}`;

        // Generate presigned URL for upload
        const uploadUrl = await generateUploadUrl(
          process.env.DOCUMENTS_BUCKET,
          s3Key,
          doc.contentType || 'application/octet-stream',
          3600 // 1 hour expiry
        );

        // Store document metadata
        documents.push({
          documentId,
          fileName: doc.fileName,
          fileSize: doc.fileSize || 0,
          contentType: doc.contentType || 'application/octet-stream',
          category: doc.category || 'OTHER',
          s3Key,
          uploadedAt: timestamp,
          uploadedBy: user ? user.email : body.claimant.email,
        });

        uploadUrls.push({
          documentId,
          fileName: doc.fileName,
          uploadUrl,
        });
      }
    }

    // Create claim record
    const claim = {
      claimId,
      claimantId,
      policyNumber: body.policyNumber,
      deceasedInfo: {
        firstName: body.deceased.firstName,
        lastName: body.deceased.lastName,
        dateOfBirth: body.deceased.dateOfBirth,
        dateOfDeath: body.deceased.dateOfDeath,
        causeOfDeath: body.deceased.causeOfDeath,
        placeOfDeath: body.deceased.placeOfDeath,
      },
      claimAmount: body.claimAmount || null,
      beneficiaries: body.beneficiaries || [],
      relationshipToDeceased: body.relationshipToDeceased,
      description: body.description || '',
      status: ClaimStatus.SUBMITTED,
      submittedBy: user ? user.email : body.claimant.email,
      submittedAt: timestamp,
      updatedAt: timestamp,
      documents,
      history: [
        {
          status: ClaimStatus.SUBMITTED,
          timestamp,
          note: 'Claim submitted via FNOL',
        },
      ],
    };

    // Save claim to DynamoDB
    await putItem(process.env.CLAIMS_TABLE, claim);

    // Publish event to EventBridge
    await publishEvent('ClaimSubmitted', {
      claimId,
      claimantId,
      policyNumber: body.policyNumber,
      status: ClaimStatus.SUBMITTED,
      timestamp,
    });

    console.log('Claim created successfully:', claimId);

    // Return success response with upload URLs
    return buildResponse(201, {
      message: 'Claim submitted successfully',
      claimId,
      claimantId,
      status: ClaimStatus.SUBMITTED,
      uploadUrls, // Presigned URLs for document upload
    });
  } catch (error) {
    console.error('Error submitting FNOL:', error);
    return buildErrorResponse(500, 'Failed to submit claim', error);
  }
};

/**
 * Validate FNOL submission data
 */
function validateFNOLSubmission(body) {
  // Validate claimant information
  if (!body.claimant) {
    return 'Claimant information is required';
  }

  if (!body.claimant.firstName || !body.claimant.lastName) {
    return 'Claimant first and last name are required';
  }

  if (!body.claimant.email || !isValidEmail(body.claimant.email)) {
    return 'Valid claimant email is required';
  }

  if (!body.claimant.phone || !isValidPhone(body.claimant.phone)) {
    return 'Valid claimant phone number is required';
  }

  // Validate policy number
  if (!body.policyNumber) {
    return 'Policy number is required';
  }

  // Validate deceased information
  if (!body.deceased) {
    return 'Deceased information is required';
  }

  if (!body.deceased.firstName || !body.deceased.lastName) {
    return 'Deceased first and last name are required';
  }

  if (!body.deceased.dateOfDeath) {
    return 'Date of death is required';
  }

  if (!body.deceased.causeOfDeath) {
    return 'Cause of death is required';
  }

  // Validate relationship
  if (!body.relationshipToDeceased) {
    return 'Relationship to deceased is required';
  }

  return null;
}
