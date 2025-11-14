# Serverless Life Insurance Claims Processing Application

A modern, event-driven serverless application for processing life insurance claims built on AWS.

## Architecture Overview

This application implements a complete claims processing lifecycle using AWS serverless services:

- **API Gateway**: RESTful API endpoints
- **AWS Lambda**: Microservices for business logic
- **DynamoDB**: NoSQL database for claims data
- **Cognito**: User authentication and authorization
- **EventBridge**: Event-driven architecture
- **SNS**: Real-time notifications
- **S3**: Document storage

## Features

- **FNOL (First Notice of Loss)**: Submit new claims
- **Claimant Portal**: Track claim status and submit documents
- **Claims Processing**: Automated workflow with manual review steps
- **Adjuster Dashboard**: Review and process claims
- **Real-time Notifications**: Status updates via email/SMS
- **Document Management**: Upload and manage claim documents

## Project Structure

```
insurance-claims-app/
├── backend/
│   ├── functions/          # Lambda function code
│   │   ├── fnol/          # FNOL submission
│   │   ├── claims/        # Claims processing
│   │   ├── adjusters/     # Adjuster operations
│   │   └── notifications/ # Notification handlers
│   └── layers/            # Shared Lambda layers
├── infrastructure/        # AWS SAM/CDK templates
├── frontend/             # React application
└── docs/                 # Documentation
```

## Prerequisites

- Node.js 18.x or later
- AWS CLI configured
- AWS SAM CLI or AWS CDK
- Valid AWS account

## Deployment

See [DEPLOYMENT.md](./docs/DEPLOYMENT.md) for detailed deployment instructions.

## Getting Started

1. Deploy infrastructure: `cd infrastructure && sam deploy --guided`
2. Deploy backend: Functions are deployed with infrastructure
3. Deploy frontend: `cd frontend && npm run build && aws s3 sync build/ s3://your-bucket`

## License

MIT
