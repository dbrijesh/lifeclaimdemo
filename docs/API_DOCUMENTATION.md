# API Documentation

REST API documentation for the Insurance Claims Processing Application.

## Base URL

```
https://{api-id}.execute-api.{region}.amazonaws.com/{environment}
```

## Authentication

All API endpoints (except public endpoints) require authentication using AWS Cognito.

**Headers:**
```
Authorization: Bearer {id_token}
Content-Type: application/json
```

## Endpoints

### FNOL (First Notice of Loss)

#### Submit FNOL

Creates a new life insurance claim.

**Endpoint:** `POST /fnol`

**Request Body:**
```json
{
  "claimant": {
    "firstName": "John",
    "lastName": "Doe",
    "email": "john.doe@example.com",
    "phone": "+1234567890",
    "dateOfBirth": "1980-01-15",
    "address": {
      "street": "123 Main St",
      "city": "Springfield",
      "state": "IL",
      "zipCode": "62701"
    }
  },
  "policyNumber": "POL-12345678",
  "deceased": {
    "firstName": "Jane",
    "lastName": "Doe",
    "dateOfBirth": "1950-05-20",
    "dateOfDeath": "2024-01-15",
    "causeOfDeath": "Natural causes",
    "placeOfDeath": "Springfield General Hospital"
  },
  "relationshipToDeceased": "SPOUSE",
  "description": "Additional information about the claim..."
}
```

**Response:** `201 Created`
```json
{
  "message": "Claim submitted successfully",
  "claimId": "uuid-claim-id",
  "claimantId": "uuid-claimant-id",
  "status": "SUBMITTED"
}
```

**Errors:**
- `400 Bad Request` - Invalid input data
- `401 Unauthorized` - Missing or invalid auth token
- `500 Internal Server Error` - Server error

---

### Claims

#### Get All Claims

Retrieves all claims, optionally filtered by status or claimant.

**Endpoint:** `GET /claims`

**Query Parameters:**
- `status` (optional) - Filter by claim status (SUBMITTED, UNDER_REVIEW, etc.)
- `claimantId` (optional) - Filter by claimant ID

**Response:** `200 OK`
```json
{
  "claims": [
    {
      "claimId": "uuid-claim-id",
      "claimantId": "uuid-claimant-id",
      "policyNumber": "POL-12345678",
      "status": "SUBMITTED",
      "deceasedInfo": {
        "firstName": "Jane",
        "lastName": "Doe",
        "dateOfBirth": "1950-05-20",
        "dateOfDeath": "2024-01-15",
        "causeOfDeath": "Natural causes",
        "placeOfDeath": "Springfield General Hospital"
      },
      "submittedAt": "2024-01-20T10:30:00Z",
      "updatedAt": "2024-01-20T10:30:00Z"
    }
  ],
  "count": 1
}
```

---

#### Get Claim by ID

Retrieves a specific claim by ID.

**Endpoint:** `GET /claims/{claimId}`

**Path Parameters:**
- `claimId` - The claim ID

**Response:** `200 OK`
```json
{
  "claimId": "uuid-claim-id",
  "claimantId": "uuid-claimant-id",
  "policyNumber": "POL-12345678",
  "status": "UNDER_REVIEW",
  "deceasedInfo": {
    "firstName": "Jane",
    "lastName": "Doe",
    "dateOfBirth": "1950-05-20",
    "dateOfDeath": "2024-01-15",
    "causeOfDeath": "Natural causes",
    "placeOfDeath": "Springfield General Hospital"
  },
  "relationshipToDeceased": "SPOUSE",
  "description": "Additional information...",
  "submittedAt": "2024-01-20T10:30:00Z",
  "updatedAt": "2024-01-21T14:20:00Z",
  "assignedTo": "adjuster-uuid",
  "documents": [],
  "history": [
    {
      "status": "SUBMITTED",
      "timestamp": "2024-01-20T10:30:00Z",
      "note": "Claim submitted via FNOL"
    },
    {
      "status": "UNDER_REVIEW",
      "timestamp": "2024-01-21T14:20:00Z",
      "note": "Assigned to adjuster",
      "updatedBy": "adjuster@example.com"
    }
  ]
}
```

**Errors:**
- `404 Not Found` - Claim not found

---

#### Update Claim Status

Updates the status of a claim.

**Endpoint:** `PUT /claims/{claimId}/status`

**Path Parameters:**
- `claimId` - The claim ID

**Request Body:**
```json
{
  "status": "UNDER_REVIEW",
  "note": "Claim is now being reviewed"
}
```

**Valid Status Values:**
- `SUBMITTED`
- `UNDER_REVIEW`
- `ADDITIONAL_INFO_REQUIRED`
- `APPROVED`
- `DENIED`
- `SETTLED`

**Response:** `200 OK`
```json
{
  "message": "Claim status updated successfully",
  "claim": {
    "claimId": "uuid-claim-id",
    "status": "UNDER_REVIEW",
    "updatedAt": "2024-01-21T14:20:00Z"
  }
}
```

**Errors:**
- `400 Bad Request` - Invalid status value
- `404 Not Found` - Claim not found

---

#### Upload Document

Generates a presigned URL for uploading a document to a claim.

**Endpoint:** `POST /claims/{claimId}/documents`

**Path Parameters:**
- `claimId` - The claim ID

**Request Body:**
```json
{
  "fileName": "death-certificate.pdf",
  "fileType": "application/pdf",
  "fileSize": 1024000,
  "category": "DEATH_CERTIFICATE"
}
```

**Valid Categories:**
- `DEATH_CERTIFICATE`
- `MEDICAL_RECORDS`
- `POLICY`
- `OTHER`

**Response:** `200 OK`
```json
{
  "message": "Upload URL generated successfully",
  "uploadUrl": "https://s3.amazonaws.com/...",
  "document": {
    "documentId": "uuid-document-id",
    "fileName": "death-certificate.pdf",
    "fileType": "application/pdf",
    "s3Key": "claims/claim-id/documents/doc-id-death-certificate.pdf",
    "category": "DEATH_CERTIFICATE"
  }
}
```

---

### Adjuster Operations

#### Assign Claim

Assigns a claim to an adjuster.

**Endpoint:** `POST /adjusters/assign`

**Request Body:**
```json
{
  "claimId": "uuid-claim-id",
  "adjusterId": "uuid-adjuster-id"
}
```

**Response:** `200 OK`
```json
{
  "message": "Claim assigned successfully",
  "claim": {
    "claimId": "uuid-claim-id",
    "assignedTo": "uuid-adjuster-id",
    "assignedAt": "2024-01-21T14:20:00Z"
  }
}
```

**Errors:**
- `404 Not Found` - Claim or adjuster not found

---

#### Review Claim

Allows an adjuster to review and make a decision on a claim.

**Endpoint:** `POST /adjusters/review`

**Request Body:**
```json
{
  "claimId": "uuid-claim-id",
  "decision": "APPROVE",
  "notes": "All documentation verified. Claim approved.",
  "approvedAmount": 250000
}
```

**Valid Decisions:**
- `APPROVE` - Approve the claim
- `DENY` - Deny the claim
- `REQUEST_INFO` - Request additional information

**Response:** `200 OK`
```json
{
  "message": "Claim reviewed successfully",
  "claim": {
    "claimId": "uuid-claim-id",
    "status": "APPROVED",
    "review": {
      "reviewedBy": "adjuster@example.com",
      "reviewedAt": "2024-01-22T10:00:00Z",
      "decision": "APPROVE",
      "notes": "All documentation verified. Claim approved.",
      "approvedAmount": 250000
    }
  }
}
```

---

## Events

The application publishes the following events to EventBridge:

### ClaimSubmitted
```json
{
  "source": "insurance.claims",
  "detail-type": "ClaimSubmitted",
  "detail": {
    "claimId": "uuid",
    "claimantId": "uuid",
    "policyNumber": "POL-12345678",
    "status": "SUBMITTED",
    "timestamp": "2024-01-20T10:30:00Z"
  }
}
```

### ClaimStatusChanged
```json
{
  "source": "insurance.claims",
  "detail-type": "ClaimStatusChanged",
  "detail": {
    "claimId": "uuid",
    "claimantId": "uuid",
    "oldStatus": "SUBMITTED",
    "newStatus": "UNDER_REVIEW",
    "timestamp": "2024-01-21T14:20:00Z",
    "updatedBy": "adjuster@example.com"
  }
}
```

### ClaimAssigned
```json
{
  "source": "insurance.claims",
  "detail-type": "ClaimAssigned",
  "detail": {
    "claimId": "uuid",
    "claimantId": "uuid",
    "adjusterId": "uuid",
    "adjusterEmail": "adjuster@example.com",
    "timestamp": "2024-01-21T14:20:00Z"
  }
}
```

### ClaimReviewed
```json
{
  "source": "insurance.claims",
  "detail-type": "ClaimReviewed",
  "detail": {
    "claimId": "uuid",
    "claimantId": "uuid",
    "decision": "APPROVE",
    "newStatus": "APPROVED",
    "reviewedBy": "adjuster@example.com",
    "timestamp": "2024-01-22T10:00:00Z"
  }
}
```

## Error Responses

All error responses follow this format:

```json
{
  "error": "Error message describing what went wrong"
}
```

In development environment, additional details may be included:

```json
{
  "error": "Error message",
  "details": "Detailed error information"
}
```

## Rate Limiting

API Gateway throttling limits apply:
- Default: 10,000 requests per second
- Burst: 5,000 requests

## Pagination

Currently, pagination is not implemented. All results are returned in a single response. This should be implemented for production use with large datasets.
