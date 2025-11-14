const {
  buildResponse,
  buildErrorResponse,
  getItem,
  updateItem,
  publishEvent,
  getTimestamp,
  ClaimStatus,
  getUserFromEvent,
} = require('/opt/nodejs/utils');

/**
 * Lambda handler for adjuster to review and make decisions on claims
 */
exports.handler = async (event) => {
  console.log('Review Claim Event:', JSON.stringify(event, null, 2));

  try {
    const body = JSON.parse(event.body);
    const user = getUserFromEvent(event);

    if (!body.claimId) {
      return buildErrorResponse(400, 'Claim ID is required');
    }

    if (!body.decision) {
      return buildErrorResponse(400, 'Decision is required');
    }

    // Validate decision
    const validDecisions = ['APPROVE', 'DENY', 'REQUEST_INFO'];
    if (!validDecisions.includes(body.decision)) {
      return buildErrorResponse(400, `Invalid decision. Must be one of: ${validDecisions.join(', ')}`);
    }

    // Get existing claim
    const claim = await getItem(process.env.CLAIMS_TABLE, { claimId: body.claimId });

    if (!claim) {
      return buildErrorResponse(404, 'Claim not found');
    }

    const timestamp = getTimestamp();

    // Determine new status based on decision
    let newStatus;
    switch (body.decision) {
      case 'APPROVE':
        newStatus = ClaimStatus.APPROVED;
        break;
      case 'DENY':
        newStatus = ClaimStatus.DENIED;
        break;
      case 'REQUEST_INFO':
        newStatus = ClaimStatus.ADDITIONAL_INFO_REQUIRED;
        break;
    }

    // Create review object
    const review = {
      reviewedBy: user ? user.email : 'unknown',
      reviewedAt: timestamp,
      decision: body.decision,
      notes: body.notes || '',
      approvedAmount: body.decision === 'APPROVE' ? body.approvedAmount : null,
    };

    // Create history entry
    const historyEntry = {
      status: newStatus,
      timestamp,
      note: `Claim ${body.decision.toLowerCase()}ed by adjuster${body.notes ? ': ' + body.notes : ''}`,
      updatedBy: user ? user.email : 'unknown',
    };

    // Update claim
    const updatedClaim = await updateItem(
      process.env.CLAIMS_TABLE,
      { claimId: body.claimId },
      'SET #status = :status, review = :review, updatedAt = :timestamp, history = list_append(if_not_exists(history, :emptyList), :historyEntry)',
      {
        ':status': newStatus,
        ':review': review,
        ':timestamp': timestamp,
        ':historyEntry': [historyEntry],
        ':emptyList': [],
      },
      {
        '#status': 'status',
      }
    );

    // If approved, also set approved amount
    if (body.decision === 'APPROVE' && body.approvedAmount) {
      await updateItem(
        process.env.CLAIMS_TABLE,
        { claimId: body.claimId },
        'SET approvedAmount = :amount',
        {
          ':amount': body.approvedAmount,
        }
      );
    }

    // Publish event
    await publishEvent('ClaimReviewed', {
      claimId: body.claimId,
      claimantId: claim.claimantId,
      decision: body.decision,
      newStatus,
      reviewedBy: user ? user.email : 'unknown',
      timestamp,
    });

    console.log(`Claim ${body.claimId} reviewed: ${body.decision}`);

    return buildResponse(200, {
      message: 'Claim reviewed successfully',
      claim: updatedClaim,
    });
  } catch (error) {
    console.error('Error reviewing claim:', error);
    return buildErrorResponse(500, 'Failed to review claim', error);
  }
};
