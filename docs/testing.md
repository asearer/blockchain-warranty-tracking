# WarrantyChain Testing Guide

## Overview

This comprehensive testing guide covers all aspects of testing the WarrantyChain blockchain warranty tracking system, including unit tests, integration tests, end-to-end tests, and security testing.

## Table of Contents

- [Testing Strategy](#testing-strategy)
- [Testing Environment Setup](#testing-environment-setup)
- [Smart Contract Testing](#smart-contract-testing)
- [Backend API Testing](#backend-api-testing)
- [Frontend Testing](#frontend-testing)
- [Integration Testing](#integration-testing)
- [End-to-End Testing](#end-to-end-testing)
- [Performance Testing](#performance-testing)
- [Security Testing](#security-testing)
- [Test Automation](#test-automation)
- [Testing Best Practices](#testing-best-practices)
- [Troubleshooting Tests](#troubleshooting-tests)

## Testing Strategy

### Testing Pyramid

```
                    /\
                   /  \
                  / E2E \ 
                 /      \
                /________\
               /          \
              / Integration \
             /              \
            /________________\
           /                  \
          /     Unit Tests     \
         /                      \
        /________________________\
```

### Test Types

1. **Unit Tests (70%)**
   - Individual functions and components
   - Fast execution, isolated testing
   - High code coverage target (>90%)

2. **Integration Tests (20%)**
   - Component interactions
   - API endpoint testing
   - Database interactions
   - Smart contract integration

3. **End-to-End Tests (10%)**
   - Complete user workflows
   - Cross-browser testing
   - Real network interactions

### Testing Principles

- **Arrange, Act, Assert (AAA)** pattern
- **Test-Driven Development (TDD)** where applicable
- **Behavior-Driven Development (BDD)** for complex scenarios
- **Fast feedback loops**
- **Reliable and deterministic tests**
- **Maintainable test code**

## Testing Environment Setup

### Prerequisites

```bash
# Install testing dependencies
npm install --save-dev jest supertest @testing-library/react @testing-library/jest-dom
npm install --save-dev cypress playwright hardhat chai ethers-test-helpers

# Python testing dependencies
pip install pytest pytest-cov pytest-mock requests-mock
```

### Environment Configuration

Create test-specific environment files:

#### Smart Contracts Test Config

```javascript
// contracts/hardhat.config.js
module.exports = {
  solidity: "0.8.17",
  networks: {
    hardhat: {
      chainId: 1337,
      gas: 12000000,
      gasPrice: 20000000000,
      allowUnlimitedContractSize: true
    }
  },
  mocha: {
    timeout: 40000
  },
  gasReporter: {
    enabled: process.env.REPORT_GAS !== undefined,
    currency: "USD"
  }
};
```

#### Backend Test Config

```javascript
// backend/jest.config.js
module.exports = {
  testEnvironment: 'node',
  setupFilesAfterEnv: ['<rootDir>/src/test/setup.js'],
  testMatch: [
    '<rootDir>/src/**/__tests__/**/*.js',
    '<rootDir>/src/**/*.test.js'
  ],
  collectCoverageFrom: [
    'src/**/*.js',
    '!src/test/**',
    '!src/**/*.config.js'
  ],
  coverageThreshold: {
    global: {
      branches: 80,
      functions: 80,
      lines: 80,
      statements: 80
    }
  }
};
```

#### Frontend Test Config

```javascript
// frontend/src/setupTests.js
import '@testing-library/jest-dom';
import { configure } from '@testing-library/react';

configure({ testIdAttribute: 'data-testid' });

// Mock Web3 provider
global.ethereum = {
  request: jest.fn(),
  on: jest.fn(),
  removeListener: jest.fn()
};
```

## Smart Contract Testing

### Unit Tests

```javascript
// contracts/test/WarrantyRegistry.test.js
const { expect } = require("chai");
const { ethers } = require("hardhat");
const { time } = require("@nomicfoundation/hardhat-network-helpers");

describe("WarrantyRegistry", function () {
  let warrantyRegistry;
  let owner, addr1, addr2;
  let warrantyId;

  beforeEach(async function () {
    [owner, addr1, addr2] = await ethers.getSigners();
    
    const WarrantyRegistry = await ethers.getContractFactory("WarrantyRegistry");
    warrantyRegistry = await WarrantyRegistry.deploy();
    await warrantyRegistry.waitForDeployment();

    warrantyId = ethers.id("test-warranty-123");
  });

  describe("Warranty Registration", function () {
    it("Should register a new warranty", async function () {
      const startTime = Math.floor(Date.now() / 1000);
      const endTime = startTime + (365 * 24 * 60 * 60);
      const metadataURI = "ipfs://QmTest123";

      await expect(
        warrantyRegistry.registerWarranty(
          warrantyId,
          addr1.address,
          startTime,
          endTime,
          metadataURI
        )
      )
        .to.emit(warrantyRegistry, "WarrantyRegistered")
        .withArgs(warrantyId, addr1.address, startTime, endTime, metadataURI);

      const warranty = await warrantyRegistry.getWarranty(warrantyId);
      expect(warranty.owner).to.equal(addr1.address);
      expect(warranty.startTimestamp).to.equal(startTime);
      expect(warranty.endTimestamp).to.equal(endTime);
      expect(warranty.metadataURI).to.equal(metadataURI);
    });

    it("Should reject duplicate warranty registration", async function () {
      const startTime = Math.floor(Date.now() / 1000);
      const endTime = startTime + (365 * 24 * 60 * 60);

      await warrantyRegistry.registerWarranty(
        warrantyId,
        addr1.address,
        startTime,
        endTime,
        "ipfs://QmTest123"
      );

      await expect(
        warrantyRegistry.registerWarranty(
          warrantyId,
          addr2.address,
          startTime,
          endTime,
          "ipfs://QmTest456"
        )
      ).to.be.revertedWith("Already registered");
    });
  });

  describe("Warranty Transfer", function () {
    beforeEach(async function () {
      const startTime = Math.floor(Date.now() / 1000);
      const endTime = startTime + (365 * 24 * 60 * 60);
      
      await warrantyRegistry.registerWarranty(
        warrantyId,
        addr1.address,
        startTime,
        endTime,
        "ipfs://QmTest123"
      );
    });

    it("Should transfer warranty ownership", async function () {
      await expect(
        warrantyRegistry.connect(addr1).transferWarranty(warrantyId, addr2.address)
      )
        .to.emit(warrantyRegistry, "WarrantyTransferred")
        .withArgs(warrantyId, addr1.address, addr2.address);

      const warranty = await warrantyRegistry.getWarranty(warrantyId);
      expect(warranty.owner).to.equal(addr2.address);
    });

    it("Should reject unauthorized transfers", async function () {
      await expect(
        warrantyRegistry.connect(addr2).transferWarranty(warrantyId, addr2.address)
      ).to.be.revertedWith("Not owner");
    });
  });

  describe("Gas Usage Tests", function () {
    it("Should register warranty within gas limits", async function () {
      const tx = await warrantyRegistry.registerWarranty(
        warrantyId,
        addr1.address,
        Math.floor(Date.now() / 1000),
        Math.floor(Date.now() / 1000) + 31536000,
        "ipfs://QmTest123"
      );

      const receipt = await tx.wait();
      expect(receipt.gasUsed).to.be.lessThan(100000);
    });
  });
});
```

### Integration Tests with Multiple Contracts

```javascript
describe("Multi-Contract Integration", function () {
  let warrantyRegistry, warrantyMarketplace;
  
  beforeEach(async function () {
    // Deploy multiple contracts and test interactions
    const WarrantyRegistry = await ethers.getContractFactory("WarrantyRegistry");
    warrantyRegistry = await WarrantyRegistry.deploy();
    
    const WarrantyMarketplace = await ethers.getContractFactory("WarrantyMarketplace");
    warrantyMarketplace = await WarrantyMarketplace.deploy(warrantyRegistry.address);
  });

  it("Should allow marketplace to interact with registry", async function () {
    // Test cross-contract functionality
  });
});
```

### Running Smart Contract Tests

```bash
cd contracts

# Run all tests
npm test

# Run specific test file
npx hardhat test test/WarrantyRegistry.test.js

# Run with gas reporting
REPORT_GAS=true npm test

# Run with coverage
npm run test:coverage
```

## Backend API Testing

### Unit Tests

```javascript
// backend/src/test/warranty.test.js
const request = require('supertest');
const app = require('../index');
const { ethers } = require('ethers');

describe('Warranty API', () => {
  let server;
  
  beforeAll(async () => {
    server = app.listen(0); // Use random port
  });

  afterAll(async () => {
    await server.close();
  });

  describe('POST /api/register', () => {
    it('should register a new warranty', async () => {
      const warrantyData = {
        serial: 'TEST123',
        owner: '0x1234567890123456789012345678901234567890',
        startTimestamp: Math.floor(Date.now() / 1000),
        endTimestamp: Math.floor(Date.now() / 1000) + 31536000,
        productName: 'Test Product',
        manufacturer: 'Test Corp'
      };

      const response = await request(app)
        .post('/api/register')
        .field('serial', warrantyData.serial)
        .field('owner', warrantyData.owner)
        .field('startTimestamp', warrantyData.startTimestamp)
        .field('endTimestamp', warrantyData.endTimestamp)
        .field('productName', warrantyData.productName)
        .field('manufacturer', warrantyData.manufacturer)
        .expect(201);

      expect(response.body.success).toBe(true);
      expect(response.body.warrantyId).toBeDefined();
      expect(response.body.transactionHash).toBeDefined();
    });

    it('should validate required fields', async () => {
      const response = await request(app)
        .post('/api/register')
        .field('serial', 'TEST123')
        .expect(400);

      expect(response.body.error).toContain('owner address');
    });

    it('should validate owner address format', async () => {
      const response = await request(app)
        .post('/api/register')
        .field('serial', 'TEST123')
        .field('owner', 'invalid-address')
        .expect(400);

      expect(response.body.error).toContain('Invalid owner address');
    });
  });

  describe('GET /api/warranty/:id', () => {
    it('should retrieve warranty information', async () => {
      // Mock warranty ID
      const warrantyId = '0x' + '1'.repeat(64);
      
      const response = await request(app)
        .get(`/api/warranty/${warrantyId}`)
        .expect(200);

      expect(response.body.warrantyId).toBe(warrantyId);
      expect(response.body.owner).toBeDefined();
    });

    it('should return 404 for non-existent warranty', async () => {
      const warrantyId = '0x' + '0'.repeat(64);
      
      await request(app)
        .get(`/api/warranty/${warrantyId}`)
        .expect(404);
    });
  });

  describe('POST /api/transfer', () => {
    it('should transfer warranty ownership', async () => {
      const transferData = {
        warrantyId: '0x' + '1'.repeat(64),
        newOwner: '0x9876543210987654321098765432109876543210'
      };

      const response = await request(app)
        .post('/api/transfer')
        .send(transferData)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.newOwner).toBe(transferData.newOwner);
    });
  });
});
```

### Service Layer Tests

```javascript
// backend/src/test/services/warrantyService.test.js
const WarrantyService = require('../services/warrantyService');
const { ethers } = require('ethers');

describe('WarrantyService', () => {
  let warrantyService;
  let mockContract;

  beforeEach(() => {
    mockContract = {
      registerWarranty: jest.fn(),
      transferWarranty: jest.fn(),
      getWarranty: jest.fn()
    };

    warrantyService = new WarrantyService(mockContract);
  });

  describe('generateWarrantyId', () => {
    it('should generate valid warranty ID', () => {
      const data = { serial: 'TEST123', timestamp: Date.now() };
      const warrantyId = warrantyService.generateWarrantyId(data);

      expect(warrantyId).toMatch(/^0x[a-fA-F0-9]{64}$/);
      expect(ethers.isHexString(warrantyId, 32)).toBe(true);
    });

    it('should generate unique IDs for different data', () => {
      const data1 = { serial: 'TEST123' };
      const data2 = { serial: 'TEST456' };

      const id1 = warrantyService.generateWarrantyId(data1);
      const id2 = warrantyService.generateWarrantyId(data2);

      expect(id1).not.toBe(id2);
    });
  });

  describe('validateWarrantyData', () => {
    it('should validate correct warranty data', () => {
      const data = {
        serial: 'TEST123',
        owner: '0x1234567890123456789012345678901234567890',
        startTimestamp: Math.floor(Date.now() / 1000),
        endTimestamp: Math.floor(Date.now() / 1000) + 31536000
      };

      expect(() => warrantyService.validateWarrantyData(data)).not.toThrow();
    });

    it('should reject invalid owner address', () => {
      const data = {
        serial: 'TEST123',
        owner: 'invalid-address',
        startTimestamp: Math.floor(Date.now() / 1000),
        endTimestamp: Math.floor(Date.now() / 1000) + 31536000
      };

      expect(() => warrantyService.validateWarrantyData(data))
        .toThrow('Invalid owner address');
    });
  });
});
```

### Database Tests

```javascript
// backend/src/test/database.test.js
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const WarrantyModel = require('../models/Warranty');

describe('Database Operations', () => {
  let mongoServer;

  beforeAll(async () => {
    mongoServer = await MongoMemoryServer.create();
    const mongoUri = mongoServer.getUri();
    await mongoose.connect(mongoUri);
  });

  afterAll(async () => {
    await mongoose.disconnect();
    await mongoServer.stop();
  });

  beforeEach(async () => {
    await WarrantyModel.deleteMany({});
  });

  describe('Warranty Model', () => {
    it('should save warranty metadata', async () => {
      const warrantyData = {
        warrantyId: '0x' + '1'.repeat(64),
        serial: 'TEST123',
        productName: 'Test Product',
        owner: '0x1234567890123456789012345678901234567890',
        createdAt: new Date()
      };

      const warranty = new WarrantyModel(warrantyData);
      const savedWarranty = await warranty.save();

      expect(savedWarranty._id).toBeDefined();
      expect(savedWarranty.warrantyId).toBe(warrantyData.warrantyId);
    });

    it('should enforce unique warranty IDs', async () => {
      const warrantyData = {
        warrantyId: '0x' + '1'.repeat(64),
        serial: 'TEST123',
        owner: '0x1234567890123456789012345678901234567890'
      };

      const warranty1 = new WarrantyModel(warrantyData);
      await warranty1.save();

      const warranty2 = new WarrantyModel(warrantyData);
      
      await expect(warranty2.save()).rejects.toThrow();
    });
  });
});
```

### Running Backend Tests

```bash
cd backend

# Run all tests
npm test

# Run specific test file
npm test -- warranty.test.js

# Run with coverage
npm run test:coverage

# Run in watch mode
npm test -- --watch

# Run integration tests only
npm test -- --testPathPattern=integration
```

## Frontend Testing

### Component Unit Tests

```javascript
// frontend/src/components/__tests__/WarrantyCard.test.js
import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import WarrantyCard from '../WarrantyCard';

const mockWarranty = {
  warrantyId: '0x123',
  productName: 'MacBook Pro',
  manufacturer: 'Apple',
  isActive: true,
  endDate: '2024-12-01T00:00:00.000Z',
  owner: '0x1234567890123456789012345678901234567890'
};

const renderWithRouter = (component) => {
  return render(
    <BrowserRouter>
      {component}
    </BrowserRouter>
  );
};

describe('WarrantyCard', () => {
  it('renders warranty information correctly', () => {
    renderWithRouter(<WarrantyCard warranty={mockWarranty} />);

    expect(screen.getByText('MacBook Pro')).toBeInTheDocument();
    expect(screen.getByText('Apple')).toBeInTheDocument();
    expect(screen.getByText(/Active/)).toBeInTheDocument();
  });

  it('displays warranty status correctly', () => {
    const expiredWarranty = { ...mockWarranty, isActive: false };
    renderWithRouter(<WarrantyCard warranty={expiredWarranty} />);

    expect(screen.getByText(/Expired/)).toBeInTheDocument();
  });

  it('handles transfer button click', () => {
    const onTransfer = jest.fn();
    renderWithRouter(
      <WarrantyCard warranty={mockWarranty} onTransfer={onTransfer} />
    );

    const transferButton = screen.getByText('Transfer');
    fireEvent.click(transferButton);

    expect(onTransfer).toHaveBeenCalledWith(mockWarranty.warrantyId);
  });

  it('formats warranty ID correctly', () => {
    renderWithRouter(<WarrantyCard warranty={mockWarranty} />);

    const formattedId = screen.getByText('0x123...123');
    expect(formattedId).toBeInTheDocument();
  });
});
```

### Hook Tests

```javascript
// frontend/src/hooks/__tests__/useWarranty.test.js
import { renderHook, act } from '@testing-library/react';
import useWarranty from '../useWarranty';
import * as api from '../../services/api';

jest.mock('../../services/api');

describe('useWarranty', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should fetch warranty data', async () => {
    const mockWarranty = {
      warrantyId: '0x123',
      owner: '0x456',
      productName: 'Test Product'
    };

    api.getWarranty.mockResolvedValue(mockWarranty);

    const { result } = renderHook(() => useWarranty('0x123'));

    expect(result.current.loading).toBe(true);

    await act(async () => {
      await new Promise(resolve => setTimeout(resolve, 0));
    });

    expect(result.current.loading).toBe(false);
    expect(result.current.warranty).toEqual(mockWarranty);
    expect(result.current.error).toBe(null);
  });

  it('should handle API errors', async () => {
    const errorMessage = 'Warranty not found';
    api.getWarranty.mockRejectedValue(new Error(errorMessage));

    const { result } = renderHook(() => useWarranty('0x123'));

    await act(async () => {
      await new Promise(resolve => setTimeout(resolve, 0));
    });

    expect(result.current.loading).toBe(false);
    expect(result.current.warranty).toBe(null);
    expect(result.current.error).toBe(errorMessage);
  });
});
```

### Web3 Integration Tests

```javascript
// frontend/src/__tests__/web3Integration.test.js
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { WagmiConfig } from 'wagmi';
import { createTestClient } from 'wagmi/test';
import App from '../App';

const testClient = createTestClient({
  chains: [/* test chains */],
  connectors: [/* test connectors */]
});

describe('Web3 Integration', () => {
  it('should connect wallet successfully', async () => {
    render(
      <WagmiConfig client={testClient}>
        <App />
      </WagmiConfig>
    );

    const connectButton = screen.getByText('Connect Wallet');
    fireEvent.click(connectButton);

    await waitFor(() => {
      expect(screen.getByText(/Connected:/)).toBeInTheDocument();
    });
  });

  it('should handle wallet connection errors', async () => {
    // Mock wallet connection error
    const mockError = new Error('User rejected connection');
    jest.spyOn(console, 'error').mockImplementation(() => {});

    render(
      <WagmiConfig client={testClient}>
        <App />
      </WagmiConfig>
    );

    // Simulate connection error and verify error handling
  });
});
```

### Running Frontend Tests

```bash
cd frontend

# Run all tests
npm test

# Run specific test file
npm test -- WarrantyCard.test.js

# Run with coverage
npm test -- --coverage --watchAll=false

# Run in watch mode
npm test -- --watch

# Update snapshots
npm test -- --updateSnapshot
```

## Integration Testing

### API Integration Tests

```javascript
// integration/api.integration.test.js
const request = require('supertest');
const { spawn } = require('child_process');
const { ethers } = require('ethers');

describe('API Integration Tests', () => {
  let backendProcess;
  let hardhatProcess;
  const API_BASE = 'http://localhost:3001/api';

  beforeAll(async () => {
    // Start Hardhat node
    hardhatProcess = spawn('npm', ['run', 'node'], { 
      cwd: '../contracts',
      stdio: 'pipe' 
    });

    // Wait for Hardhat to start
    await new Promise(resolve => setTimeout(resolve, 5000));

    // Deploy contracts
    await new Promise((resolve, reject) => {
      const deploy = spawn('npm', ['run', 'deploy:localhost'], {
        cwd: '../contracts',
        stdio: 'pipe'
      });
      
      deploy.on('close', (code) => {
        if (code === 0) resolve();
        else reject(new Error('Contract deployment failed'));
      });
    });

    // Start backend
    backendProcess = spawn('npm', ['run', 'dev'], {
      cwd: '../backend',
      stdio: 'pipe',
      env: { ...process.env, PORT: 3001 }
    });

    // Wait for backend to start
    await new Promise(resolve => setTimeout(resolve, 3000));
  });

  afterAll(async () => {
    if (backendProcess) backendProcess.kill();
    if (hardhatProcess) hardhatProcess.kill();
  });

  it('should complete full warranty lifecycle', async () => {
    // 1. Register warranty
    const registerResponse = await request(API_BASE)
      .post('/register')
      .field('serial', 'INTEGRATION_TEST_123')
      .field('owner', '0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266')
      .field('startTimestamp', Math.floor(Date.now() / 1000))
      .field('endTimestamp', Math.floor(Date.now() / 1000) + 31536000)
      .field('productName', 'Integration Test Product')
      .expect(201);

    const { warrantyId } = registerResponse.body;

    // 2. Retrieve warranty
    const getResponse = await request(API_BASE)
      .get(`/warranty/${warrantyId}`)
      .expect(200);

    expect(getResponse.body.warrantyId).toBe(warrantyId);
    expect(getResponse.body.owner).toBe('0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266');

    // 3. Transfer warranty
    const transferResponse = await request(API_BASE)
      .post('/transfer')
      .send({
        warrantyId,
        newOwner: '0x70997970C51812dc3A010C7d01b50e0d17dc79C8'
      })
      .expect(200);

    expect(transferResponse.body.success).toBe(true);

    // 4. Verify transfer
    const verifyResponse = await request(API_BASE)
      .get(`/warranty/${warrantyId}`)
      .expect(200);

    expect(verifyResponse.body.owner).toBe('0x70997970C51812dc3A010C7d01b50e0d17dc79C8');
  });
});
```

### Cross-Component Integration

```javascript
// integration/frontend-backend.integration.test.js
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { server } from '../mocks/server';
import { rest } from 'msw';
import App from '../App';

describe('Frontend-Backend Integration', () => {
  beforeAll(() => server.listen());
  afterEach(() => server.resetHandlers());
  afterAll(() => server.close());

  it('should register warranty through UI', async () => {
    server.use(
      rest.post('/api/register', (req, res, ctx) => {
        return res(ctx.json({
          success: true,
          warrantyId: '0x123',
          transactionHash: '0x456'
        }));
      })
    );

    render(<App />);

    // Navigate to register page
    fireEvent.click(screen.getByText('Register Warranty'));

    // Fill form
    fireEvent.change(screen.getByLabelText('Serial Number'), {
      target: { value: 'TEST123' }
    });
    fireEvent.change(screen.getByLabelText('Product Name'), {
      target: { value: 'Test Product' }
    });

    // Submit form
    fireEvent.click(screen.getByText('Register'));

    // Wait for success message
    await waitFor(() => {
      expect(screen.getByText('Warranty registered successfully')).toBeInTheDocument();
    });
  });
});
```

## End-to-End Testing

### Cypress E2E Tests

```javascript
// cypress/e2e/warranty-lifecycle.cy.js
describe('Warranty Lifecycle', () => {
  beforeEach(() => {
    // Mock Web3 provider
    cy.visit('/', {
      onBeforeLoad(win) {
        win.ethereum = {
          request: cy.stub().resolves(['0x123456789']),
          on: cy.stub(),
          removeListener: cy.stub()
        };
      }
    });
  });

  it('should complete full warranty management flow', () => {
    // Connect wallet
    cy.get('[data-testid="connect-wallet"]').click();
    cy.get('[data-testid="wallet-address"]').should('contain', '0x1234');

    // Navigate to register warranty
    cy.get('[data-testid="nav-register"]').click();
    cy.url().should('include', '/register');

    // Fill warranty form
    cy.get('[data-testid="serial-input"]').type('E2E_TEST_123');
    cy.get('[data-testid="product-name-input"]').type('Cypress Test Product');
    cy.get('[data-testid="manufacturer-input"]').type('Test Corp');
    
    // Upload receipt
    cy.get('[data-testid="receipt-upload"]').selectFile('cypress/fixtures/sample-receipt.jpg');

    // Set warranty dates
    cy.get('[data-testid="start-date"]').type('2023-12-01');
    cy.get('[data-testid="end-date"]').type('2024-12-01');

    // Submit form
    cy.get('[data-testid="register-submit"]').click();

    // Wait for transaction
    cy.get('[data-testid="transaction-status"]')
      .should('contain', 'Processing')
      .then(() => {
        cy.get('[data-testid="transaction-status"]', { timeout: 30000 })
          .should('contain', 'Success');
      });

    // Verify warranty was created
    cy.get('[data-testid="warranty-id"]').should('exist');
    cy.get('[data-testid="warranty-id"]').then(($el) => {
      const warrantyId = $el.text();

      // Navigate to my warranties
      cy.get('[data-testid="nav-my-warranties"]').click();
      cy.get('[data-testid="warranty-list"]')
        .should('contain', 'Cypress Test Product');

      // View warranty details
      cy.get(`[data-testid="warranty-${warrantyId}"]`).click();
      cy.get('[data-testid="warranty-details"]')
        .should('contain', 'E2E_TEST_123');

      // Test transfer functionality
      cy.get('[data-testid="transfer-warranty"]').click();
      cy.get('[data-testid="new-owner-input"]')
        .type('0x9876543210987654321098765432109876543210');
      cy.get('[data-testid="confirm-transfer"]').click();

      // Verify transfer
      cy.get('[data-testid="transfer-status"]', { timeout: 30000 })
        .should('contain', 'Transfer completed');
    });
  });

  it('should handle error scenarios gracefully', () => {
    // Test invalid input handling
    cy.get('[data-testid="nav-register"]').click();
    cy.get('[data-testid="register-submit"]').click();

    cy.get('[data-testid="validation-errors"]')
      .should('contain', 'Serial number is required');

    // Test network error handling
    cy.intercept('POST', '/api/register', { forceNetworkError: true }).as('networkError');
    
    cy.get('[data-testid="serial-input"]').type('ERROR_TEST');
    
