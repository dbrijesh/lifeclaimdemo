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
 * Lambda handler for processing payment for approved claims
 */
exports.handler = async (event) => {
  console.log('Process Payment Event:', JSON.stringify(event, null, 2));

  try {
    const body = JSON.parse(event.body);
    const user = getUserFromEvent(event);

    if (!body.claimId) {
      return buildErrorResponse(400, 'Claim ID is required');
    }

    // Get existing claim
    const claim = await getItem(process.env.CLAIMS_TABLE, { claimId: body.claimId });

    if (!claim) {
      return buildErrorResponse(404, 'Claim not found');
    }

    // Verify claim is approved
    if (claim.status !== ClaimStatus.APPROVED) {
      return buildErrorResponse(400, 'Only approved claims can be processed for payment');
    }

    // Verify approved amount exists
    if (!claim.approvedAmount || claim.approvedAmount <= 0) {
      return buildErrorResponse(400, 'No approved amount found for this claim');
    }

    const timestamp = getTimestamp();

    // In a real system, this would integrate with a payment gateway
    // For now, we'll simulate payment processing
    const paymentReference = `PAY-${claim.claimId.substring(0, 8)}-${Date.now()}`;

    // Create history entry
    const historyEntry = {
      status: ClaimStatus.PAYMENT_PROCESSED,
      timestamp,
      note: `Payment of $${claim.approvedAmount.toLocaleString()} processed. Reference: ${paymentReference}`,
      updatedBy: user ? user.email : 'system',
    };

    // Update claim status
    await updateItem(
      process.env.CLAIMS_TABLE,
      { claimId: body.claimId },
      'SET #status = :status, paymentInfo = :paymentInfo, updatedAt = :timestamp, history = list_append(history, :historyEntry)',
      {
        ':status': ClaimStatus.PAYMENT_PROCESSED,
        ':paymentInfo': {
          amount: claim.approvedAmount,
          processedAt: timestamp,
          processedBy: user ? user.email : 'system',
          paymentReference,
          paymentMethod: body.paymentMethod || 'BANK_TRANSFER',
          accountNumber: body.accountNumber ? `***${body.accountNumber.slice(-4)}` : null,
        },
        ':timestamp': timestamp,
        ':historyEntry': [historyEntry],
      },
      {
        '#status': 'status',
      }
    );

    // Publish event
    await publishEvent('PaymentProcessed', {
      claimId: body.claimId,
      claimantId: claim.claimantId,
      amount: claim.approvedAmount,
      paymentReference,
      timestamp,
    });

    console.log(`Payment processed for claim ${body.claimId}: $${claim.approvedAmount}`);

    return buildResponse(200, {
      message: 'Payment processed successfully',
      paymentReference,
      amount: claim.approvedAmount,
      status: ClaimStatus.PAYMENT_PROCESSED,
    });
  } catch (error) {
    console.error('Error processing payment:', error);
    return buildErrorResponse(500, 'Failed to process payment', error);
  }
};
