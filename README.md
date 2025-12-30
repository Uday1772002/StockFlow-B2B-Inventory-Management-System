# StockFlow - Inventory Management API

Backend assignment implementation for B2B inventory management with low-stock alerts.

## Quick Start

### Prerequisites

- Node.js v16+
- MongoDB v6+

### Installation

```bash
# Install dependencies
npm install

# Setup environment
cp .env.example .env
# Edit .env with your MongoDB URI

# Start server
npm run dev
```

### Test API

```bash
# Get low-stock alerts (replace {COMPANY_ID})
curl http://localhost:3000/api/companies/\{COMPANY_ID\}/alerts/low-stock
```

## Assignment Parts

### Part 1: Code Review

**File**: [docs/PART1_CODE_REVIEW.md](docs/PART1_CODE_REVIEW.md)

Identifies 10 issues in the provided Flask code with Node.js solutions.

### Part 2: Database Design

**File**: [docs/PART2_DATABASE_DESIGN.md](docs/PART2_DATABASE_DESIGN.md)

MongoDB schema with 9 collections for inventory management.

### Part 3: API Implementation

**File**: [docs/PART3_API_IMPLEMENTATION.md](docs/PART3_API_IMPLEMENTATION.md)

Low-stock alerts API using sales velocity algorithm.

## Project Structure

```
src/
  ├── models/          # Mongoose schemas (7 models)
  ├── controllers/     # Alert logic
  ├── routes/          # API endpoints
  ├── middleware/      # Auth (stubbed)
  └── config/          # Database connection
docs/
  ├── PART1_CODE_REVIEW.md
  ├── PART2_DATABASE_DESIGN.md
  └── PART3_API_IMPLEMENTATION.md
```

## Tech Stack

- Node.js + Express
- MongoDB + Mongoose
- express-validator

## Environment Variables

```env
PORT=3000
MONGODB_URI=mongodb://localhost:27017/stockflow
NODE_ENV=development
```
