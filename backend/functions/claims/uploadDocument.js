const {
  buildResponse,
  buildErrorResponse,
  getItem,
  updateItem,
  generateUploadUrl,
  generateId,
  getTimestamp,
  getUserFromEvent,
} = require('/opt/nodejs/utils');

/**
 * Lambda handler to upload documents for a claim
 * Returns a presigned S3 URL for direct upload
 */
exports.handler = async (event) => {
  console.log('Upload Document Event:', JSON.stringify(event, null, 2));

  try {
    const claimId = event.pathParameters.claimId;
    const body = JSON.parse(event.body);
    const user = getUserFromEvent(event);

    if (!claimId) {
      return buildErrorResponse(400, 'Claim ID is required');
    }

    if (!body.fileName) {
      return buildErrorResponse(400, 'File name is required');
    }

    if (!body.fileType) {
      return buildErrorResponse(400, 'File type is required');
    }

    // Validate file type
    const allowedTypes = [
      'application/pdf',
      'image/jpeg',
      'image/png',
      'image/jpg',
      'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    ];

    if (!allowedTypes.includes(body.fileType)) {
      return buildErrorResponse(400, 'Invalid file type. Allowed types: PDF, JPEG, PNG, DOC, DOCX');
    }

    // Get existing claim
    const claim = await getItem(process.env.CLAIMS_TABLE, { claimId });

    if (!claim) {
      return buildErrorResponse(404, 'Claim not found');
    }

    // Generate document metadata
    const documentId = generateId();
    const timestamp = getTimestamp();
    const s3Key = `claims/${claimId}/documents/${documentId}-${body.fileName}`;

    const document = {
      documentId,
      fileName: body.fileName,
      fileType: body.fileType,
      fileSize: body.fileSize || null,
      s3Key,
      uploadedBy: user ? user.email : 'unknown',
      uploadedAt: timestamp,
      category: body.category || 'OTHER', // DEATH_CERTIFICATE, MEDICAL_RECORDS, POLICY, OTHER
    };

    // Generate presigned URL for upload
    const uploadUrl = await generateUploadUrl(
      process.env.DOCUMENTS_BUCKET,
      s3Key,
      body.fileType,
      3600 // 1 hour expiration
    );

    // Update claim with document metadata
    await updateItem(
      process.env.CLAIMS_TABLE,
      { claimId },
      'SET documents = list_append(if_not_exists(documents, :emptyList), :document), updatedAt = :updatedAt',
      {
        ':document': [document],
        ':emptyList': [],
        ':updatedAt': timestamp,
      }
    );

    console.log(`Document upload URL generated for claim ${claimId}`);

    return buildResponse(200, {
      message: 'Upload URL generated successfully',
      uploadUrl,
      document,
    });
  } catch (error) {
    console.error('Error generating upload URL:', error);
    return buildErrorResponse(500, 'Failed to generate upload URL', error);
  }
};
