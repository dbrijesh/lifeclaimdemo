const {
  buildResponse,
  buildErrorResponse,
  getItem,
  getUserFromEvent,
} = require('/opt/nodejs/utils');

/**
 * Lambda handler to get a single claim by ID
 */
exports.handler = async (event) => {
  console.log('Get Claim By ID Event:', JSON.stringify(event, null, 2));

  try {
    const claimId = event.pathParameters.claimId;

    if (!claimId) {
      return buildErrorResponse(400, 'Claim ID is required');
    }

    // Get claim from DynamoDB
    const claim = await getItem(process.env.CLAIMS_TABLE, { claimId });

    if (!claim) {
      return buildErrorResponse(404, 'Claim not found');
    }

    console.log('Retrieved claim:', claimId);

    return buildResponse(200, claim);
  } catch (error) {
    console.error('Error getting claim:', error);
    return buildErrorResponse(500, 'Failed to retrieve claim', error);
  }
};
