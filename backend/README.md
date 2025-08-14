# Backend (Node.js) — Warranty API

Install:
```
cd backend
npm install
```

Run (dev):
```
export PROVIDER_URL="https://polygon-rpc.com/"
export CONTRACT_ADDRESS="0x..."
export PRIVATE_KEY="0x..."
npm run dev
```

Endpoints:
- POST /api/register : multipart form with fields `serial`, `startTimestamp`, `endTimestamp`, `owner`, file `receipt`
- POST /api/transfer : JSON { warrantyId, newOwner }
- GET /api/warranty/:id : fetch warranty info (reads from blockchain in production)
