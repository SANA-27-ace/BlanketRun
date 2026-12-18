# BlanketRun ❄️

### Connecting Winter Donations with People Who Need Them

BlanketRun is a winter-relief donation and delivery platform that connects donors, recipients, and volunteers. It helps people donate essential winter items and ensures those items reach people who need them.

## The Problem

During winter, many people struggle to access essential items such as blankets and warm clothing. At the same time, people willing to donate may not know where their help is needed.

BlanketRun aims to bridge this gap through a simple digital platform.

## Our Solution

BlanketRun provides a platform where:
- Donors can list available winter essentials.
- Recipients can request the items they need.
- Matching connects suitable donations with requests.
- Volunteers can accept and complete individual deliveries.
- Partial quantities can be allocated across multiple recipients.
- Multiple donors can contribute toward one recipient's request.

## Key Features

- User registration and login
- Donor and recipient dashboards
- Donation and request management
- Automatic donation-request matching
- Partial quantity allocation
- Multiple-donor and multiple-recipient support
- Volunteer delivery management
- Delivery status tracking
- Database-backed records

## Technology Stack

**Frontend**
- React
- Vite
- CSS

**Backend and Database**
- Supabase
- PostgreSQL
- Supabase RPC functions

**AWS**
- AWS Lambda
- AWS Serverless Application Model (AWS SAM CLI)
- Docker for local Lambda testing

**Deployment**
- Vercel

## AWS Implementation

BlanketRun uses AWS SAM to define and run an AWS Lambda function that checks available donations against pending recipient requests.

The Lambda function is tested locally using AWS SAM CLI and Docker. The React frontend calls this matching endpoint, while Supabase handles the actual allocation and database updates.

## Project Structure

```text
blanketrun/
├── backend/
│   ├── events/
│   ├── src/
│   │   └── handlers/
│   └── template.yaml
├── src/
│   ├── App.jsx
│   └── App.css
├── package.json
└── README.md
```

## Running the Project Locally

### Frontend

```bash
npm install
npm run dev
```

### AWS Lambda Backend

Make sure Docker Desktop is running.

```bash
cd backend
sam build
sam local start-api
```

The local matching endpoint is:

```text
http://127.0.0.1:3000/match
```

Configure your Supabase environment variables locally before running the application. Never commit private credentials.

## AI Assistance

ChatGPT was used as an AI-assisted development and debugging tool during the project. All project functionality was tested by the team.

## Project

**Name:** BlanketRun

**Hackathon:** Bharat Builds Tour – Winter Hacks, in collaboration with AWS Builder Center

**Team:** Pirates