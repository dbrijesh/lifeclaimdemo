const AWS = require('aws-sdk');
const { v4: uuidv4 } = require('uuid');

const dynamodb = new AWS.DynamoDB.DocumentClient();
const s3 = new AWS.S3();
const eventBridge = new AWS.EventBridge();
const sns = new AWS.SNS();

/**
 * Standard API response builder
 */
const buildResponse = (statusCode, body) => {
  return {
    statusCode,
    headers: {
      'Content-Type': 'application/json',
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Credentials': true,
    },
    body: JSON.stringify(body),
  };
};

/**
 * Error response builder
 */
const buildErrorResponse = (statusCode, message, error = null) => {
  const response = {
    error: message,
  };

  if (error && process.env.Environment === 'dev') {
    response.details = error.message;
  }

  return buildResponse(statusCode, response);
};

/**
 * Publish event to EventBridge
 */
const publishEvent = async (detailType, detail, source = 'insurance.claims') => {
  const params = {
    Entries: [
      {
        Source: source,
        DetailType: detailType,
        Detail: JSON.stringify(detail),
        EventBusName: process.env.EVENT_BUS_NAME || 'default',
      },
    ],
  };

  try {
    await eventBridge.putEvents(params).promise();
    console.log(`Event published: ${detailType}`, detail);
  } catch (error) {
    console.error('Error publishing event:', error);
    throw error;
  }
};

/**
 * Send SNS notification
 */
const sendNotification = async (subject, message, email = null) => {
  const params = {
    Subject: subject,
    Message: message,
    TopicArn: process.env.NOTIFICATIONS_TOPIC,
  };

  try {
    await sns.publish(params).promise();
    console.log('Notification sent:', subject);
  } catch (error) {
    console.error('Error sending notification:', error);
    throw error;
  }
};

/**
 * Get item from DynamoDB
 */
const getItem = async (tableName, key) => {
  const params = {
    TableName: tableName,
    Key: key,
  };

  const result = await dynamodb.get(params).promise();
  return result.Item;
};

/**
 * Put item to DynamoDB
 */
const putItem = async (tableName, item) => {
  const params = {
    TableName: tableName,
    Item: item,
  };

  await dynamodb.put(params).promise();
  return item;
};

/**
 * Update item in DynamoDB
 */
const updateItem = async (tableName, key, updateExpression, expressionAttributeValues, expressionAttributeNames = null) => {
  const params = {
    TableName: tableName,
    Key: key,
    UpdateExpression: updateExpression,
    ExpressionAttributeValues: expressionAttributeValues,
    ReturnValues: 'ALL_NEW',
  };

  if (expressionAttributeNames) {
    params.ExpressionAttributeNames = expressionAttributeNames;
  }

  const result = await dynamodb.update(params).promise();
  return result.Attributes;
};

/**
 * Query DynamoDB
 */
const queryItems = async (tableName, keyConditionExpression, expressionAttributeValues, indexName = null) => {
  const params = {
    TableName: tableName,
    KeyConditionExpression: keyConditionExpression,
    ExpressionAttributeValues: expressionAttributeValues,
  };

  if (indexName) {
    params.IndexName = indexName;
  }

  const result = await dynamodb.query(params).promise();
  return result.Items;
};

/**
 * Scan DynamoDB (use sparingly)
 */
const scanItems = async (tableName, filterExpression = null, expressionAttributeValues = null) => {
  const params = {
    TableName: tableName,
  };

  if (filterExpression) {
    params.FilterExpression = filterExpression;
    params.ExpressionAttributeValues = expressionAttributeValues;
  }

  const result = await dynamodb.scan(params).promise();
  return result.Items;
};

/**
 * Generate presigned URL for S3 upload
 */
const generateUploadUrl = async (bucketName, key, contentType, expiresIn = 3600) => {
  const params = {
    Bucket: bucketName,
    Key: key,
    ContentType: contentType,
    Expires: expiresIn,
  };

  return s3.getSignedUrlPromise('putObject', params);
};

/**
 * Generate presigned URL for S3 download
 */
const generateDownloadUrl = async (bucketName, key, expiresIn = 3600) => {
  const params = {
    Bucket: bucketName,
    Key: key,
    Expires: expiresIn,
  };

  return s3.getSignedUrlPromise('getObject', params);
};

/**
 * Validate email format
 */
const isValidEmail = (email) => {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
};

/**
 * Validate phone number format
 */
const isValidPhone = (phone) => {
  const phoneRegex = /^\+?[\d\s\-()]+$/;
  return phoneRegex.test(phone);
};

/**
 * Generate unique ID
 */
const generateId = () => {
  return uuidv4();
};

/**
 * Get current timestamp
 */
const getTimestamp = () => {
  return new Date().toISOString();
};

/**
 * Claim status constants
 */
const ClaimStatus = {
  SUBMITTED: 'SUBMITTED',
  UNDER_REVIEW: 'UNDER_REVIEW',
  ADDITIONAL_INFO_REQUIRED: 'ADDITIONAL_INFO_REQUIRED',
  APPROVED: 'APPROVED',
  DENIED: 'DENIED',
  PAYMENT_PROCESSED: 'PAYMENT_PROCESSED',
  SETTLED: 'SETTLED',
};

/**
 * Extract user info from Cognito authorizer
 */
const getUserFromEvent = (event) => {
  if (!event.requestContext || !event.requestContext.authorizer) {
    return null;
  }

  const claims = event.requestContext.authorizer.claims;
  return {
    userId: claims.sub,
    email: claims.email,
    name: claims.name,
    role: claims['custom:role'] || 'claimant',
  };
};

module.exports = {
  // AWS Services
  dynamodb,
  s3,
  eventBridge,
  sns,

  // Response builders
  buildResponse,
  buildErrorResponse,

  // EventBridge
  publishEvent,

  // SNS
  sendNotification,

  // DynamoDB operations
  getItem,
  putItem,
  updateItem,
  queryItems,
  scanItems,

  // S3 operations
  generateUploadUrl,
  generateDownloadUrl,

  // Validators
  isValidEmail,
  isValidPhone,

  // Utilities
  generateId,
  getTimestamp,
  getUserFromEvent,

  // Constants
  ClaimStatus,
};
