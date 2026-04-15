# Uber Microservices Backend (Monolith to Microservices Migration)

![Architecture](https://img.shields.io/badge/architecture-microservices-0a7ea4?style=for-the-badge)
![Node.js](https://img.shields.io/badge/Node.js-18%2B-5FA04E?style=for-the-badge&logo=node.js&logoColor=white)
![Express](https://img.shields.io/badge/Express-5.x-000000?style=for-the-badge&logo=express&logoColor=white)
![MongoDB](https://img.shields.io/badge/MongoDB-Mongoose-47A248?style=for-the-badge&logo=mongodb&logoColor=white)
![RabbitMQ](https://img.shields.io/badge/RabbitMQ-amqplib-FF6600?style=for-the-badge&logo=rabbitmq&logoColor=white)
![JWT](https://img.shields.io/badge/Auth-JWT-000000?style=for-the-badge&logo=jsonwebtokens&logoColor=white)
![Gateway](https://img.shields.io/badge/API-Gateway-2b6cb0?style=for-the-badge)
![Status](https://img.shields.io/badge/status-learning%20project%20%2F%20in%20progress-F59E0B?style=for-the-badge)

## 1. Project Overview

This repository is a **short but real migration slice** of an Uber-like backend moved from a monolith toward a **microservices architecture**.

Instead of one large app containing users, captains, and rides together, responsibilities are split into independent services:

- `gateway` for request routing
- `user` for rider identity/auth
- `captain` for driver identity/availability
- `ride` for ride lifecycle and event publishing

The goal of this migration slice is to demonstrate:

- **service decomposition** by domain boundary
- **independent data and API layers** per service
- **sync communication** through HTTP (via gateway + axios)
- **async communication** through RabbitMQ events

## 2. Why Move From Monolith to Microservices?

### Problems in a monolith

- Tight coupling between unrelated features
- Harder scaling (must scale the whole app, not one hot path)
- Slower team velocity with shared code ownership conflicts
- Higher risk deployments because all modules ship together

### Benefits targeted in this migration

- Independent service ownership (`user`, `captain`, `ride`)
- Clear API boundaries
- Better fault isolation
- Event-driven extensibility through RabbitMQ
- Easier future horizontal scaling by service

## 3. High-Level Architecture

```mermaid
flowchart LR
    Client[Client App] --> G[Gateway :3000]

    G --> U[User Service :3001]
    G --> C[Captain Service :3002]
    G --> R[Ride Service :3003]

    U --> MU[(MongoDB)]
    C --> MC[(MongoDB)]
    R --> MR[(MongoDB)]

    R -- publish new-ride --> MQ[(RabbitMQ)]
    R -- publish ride-accepted --> MQ
```

### Service boundaries

- **Gateway**
  - Reverse proxy entrypoint
  - Routes:
    - `/user` -> `http://localhost:3001`
    - `/captain` -> `http://localhost:3002`
    - `/ride` -> `http://localhost:3003`

- **User Service**
  - Register, login, logout, profile
  - Cookie-based JWT auth middleware
  - User schema and password hashing

- **Captain Service**
  - Register, login, logout, profile
  - Captain availability toggle
  - Cookie-based JWT auth middleware

- **Ride Service**
  - Create ride
  - Accept ride
  - Emits ride events to RabbitMQ queues
  - Verifies user/captain by calling profile APIs through gateway base URL

## 4. Tech Stack

### Core runtime and APIs

- Node.js
- Express 5
- express-http-proxy (gateway)
- axios (service-to-service calls)

### Data and authentication

- MongoDB + Mongoose
- bcrypt for password hashing
- jsonwebtoken for token issuance/verification
- cookie-parser for JWT from cookies

### Messaging

- RabbitMQ
- amqplib

### Dev tooling

- dotenv for environment variables
- morgan (installed in services)

## 5. End-to-End Flow (Current Implementation)

### 5.1 Auth flow

1. Client calls `POST /user/register` or `POST /captain/register`.
2. Service hashes password with bcrypt.
3. Service generates JWT and stores it in an HTTP-only cookie (`token`).
4. Protected route (`/profile`) validates JWT and loads user/captain from DB.

### 5.2 Ride creation and acceptance flow

1. Rider calls `POST /ride/create-ride`.
2. Ride service auth middleware verifies rider token and resolves rider identity.
3. Ride service writes ride document in DB with status `requested`.
4. Ride service publishes `new-ride` event to RabbitMQ.
5. Captain (or system) accepts ride via `PUT /ride/accept-ride?rideId=...`.
6. Ride status is updated to `accepted`.
7. Ride service publishes `ride-accepted` event to RabbitMQ.

This gives immediate HTTP responses to clients while distributing asynchronous domain events to consumers.

## 6. RabbitMQ Deep Dive

### 6.1 What is RabbitMQ?

RabbitMQ is a message broker that lets services communicate **asynchronously** using queues. Instead of one service directly blocking while calling another service, it can publish an event and continue.

### 6.2 Why use RabbitMQ in ride systems?

Ride systems are naturally event-driven:

- A ride is requested
- Nearby captains need notification
- Analytics, billing, and matching engines may react

If all of this is done synchronously in one request, latency increases and failures cascade. RabbitMQ decouples producers from consumers.

### 6.3 How RabbitMQ is used in this repository

A shared pattern exists in each service under `service/rabbit.js`:

- `connect()` to broker via `RABBIT_URL`
- `publishToQueue(queueName, data)`
- `subscribeToQueue(queueName, callback)`

### Implemented event publishing (Ride service)

- Queue: `new-ride`
  - published after `createRide`
- Queue: `ride-accepted`
  - published after `acceptRide`

### Current state of consumption

- Consumer helper (`subscribeToQueue`) is implemented in all services.
- Basic consumers are now wired:
  - `captain` subscribes to `new-ride`
  - `user` subscribes to `ride-accepted`
- Consumers currently log received events and provide a clean extension point for notification/matching workflows.

### 6.4 Operational advantages you gain

- Loose coupling between services
- Better scalability for high-traffic spikes
- Retry-friendly architecture
- Foundation for adding notifications, live matching, billing, and audit listeners without changing core ride APIs

## 7. Long Polling Deep Dive

### 7.1 What is long polling?

Long polling is an HTTP technique where:

1. Client sends a request for updates.
2. Server keeps request open until data is available (or timeout).
3. Server responds when an event happens.
4. Client immediately opens a new long-poll request.

It provides near real-time behavior when WebSockets are not used.

### 7.2 Why long polling is useful in ride apps

- Rider waiting for captain assignment
- Captain waiting for a nearby ride event
- Ride status waiting screens (`requested` -> `accepted` -> `started`)

Long polling reduces blind frequent polling and gives faster perceived updates.

### 7.3 How this repo currently uses it

At the moment, this codebase does **not contain a full long-poll endpoint implementation** yet (no held-request lifecycle for status updates).

What is already prepared:

- Ride status model (`requested`, `accepted`, `started`, `completed`)
- Event publication through RabbitMQ (`new-ride`, `ride-accepted`)

How long polling would connect cleanly to current architecture:

- Add endpoint, for example: `GET /ride/status/:rideId/updates`
- Keep request open until ride status changes or timeout (e.g., 25-30s)
- Return status payload and instruct client to reconnect
- Trigger response either by DB status change or RabbitMQ event listener

This is the natural next evolution of your current event-driven design.

## 8. API Surface (Current)

### User Service

- `POST /register`
- `POST /login`
- `POST /logout`
- `GET /profile` (auth required)

### Captain Service

- `POST /register`
- `POST /login`
- `POST /logout`
- `GET /profile` (auth required)
- `PATCH /toggle-availability` (auth required)

### Ride Service

- `POST /create-ride` (user auth)
- `PUT /accept-ride?rideId=...` (captain auth)

## 9. Local Setup

### 9.1 Prerequisites

- Node.js 18+
- MongoDB running (local or cloud)
- RabbitMQ running locally (default `amqp://localhost`) or remote broker

### 9.2 Environment variables

Create `.env` inside each microservice (`user`, `captain`, `ride`) with:

```env
MONGO_URI=<your-mongodb-uri>
JWT_SECRET=<your-secret>
RABBIT_URL=amqp://localhost
BASE_URL=http://localhost:3000
```

`gateway` does not require DB env vars.

### 9.3 Install and run

Install dependencies in each service directory:

```bash
cd gateway && npm install
cd ../user && npm install
cd ../captain && npm install
cd ../ride && npm install
```

Run each service in separate terminals:

```bash
# gateway
cd gateway
node app.js

# user service
cd user
node server.js

# captain service
cd captain
node server.js

# ride service
cd ride
node server.js
```

## 10. Migration Notes and Current Gaps

This repository is intentionally a partial migration slice. It already demonstrates the core microservice split and async messaging foundation.

Known implementation gaps you can treat as next milestones:

- Long-poll endpoint lifecycle is not implemented yet (held request/timeout/reconnect contract).
- Event consumers are currently minimal (logging handlers) and should be extended into concrete notification/matching side effects.

## 11. Suggested Next Steps

1. Expand RabbitMQ consumers from logging to business actions (captain matching, rider notifications).
2. Add long-poll endpoint for ride status updates.
3. Add centralized logging and correlation IDs across services.
4. Add API contract tests and integration tests (gateway + services + RabbitMQ).

## 12. Summary

You have successfully moved the core Uber-like backend concerns from monolith style toward a **microservice-first foundation**:

- Independent domain services
- Gateway routing
- JWT-protected boundaries
- Event-driven ride workflow using RabbitMQ

From here, long polling (or WebSockets later) plus consumer wiring will complete the near real-time ride experience while keeping your architecture clean, scalable, and production-aligned.
