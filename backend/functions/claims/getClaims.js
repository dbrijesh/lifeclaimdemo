const {
  buildResponse,
  buildErrorResponse,
  queryItems,
  scanItems,
  getUserFromEvent,
} = require('/opt/nodejs/utils');

/**
 * Lambda handler to get claims
 * Supports filtering by claimant, status, and adjuster
 */
exports.handler = async (event) => {
  console.log('Get Claims Event:', JSON.stringify(event, null, 2));

  try {
    const user = getUserFromEvent(event);
    const queryParams = event.queryStringParameters || {};

    let claims = [];

    // Filter by claimant (for claimant users)
    if (queryParams.claimantId) {
      claims = await queryItems(
        process.env.CLAIMS_TABLE,
        'claimantId = :claimantId',
        { ':claimantId': queryParams.claimantId },
        'ClaimantIndex'
      );
    }
    // Filter by status
    else if (queryParams.status) {
      claims = await queryItems(
        process.env.CLAIMS_TABLE,
        '#status = :status',
        { ':status': queryParams.status },
        'StatusIndex'
      );
    }
    // Get all claims (for adjusters/admins)
    else {
      claims = await scanItems(process.env.CLAIMS_TABLE);
    }

    // Sort by submission date (newest first)
    claims.sort((a, b) => new Date(b.submittedAt) - new Date(a.submittedAt));

    console.log(`Retrieved ${claims.length} claims`);

    return buildResponse(200, {
      claims,
      count: claims.length,
    });
  } catch (error) {
    console.error('Error getting claims:', error);
    return buildErrorResponse(500, 'Failed to retrieve claims', error);
  }
};
