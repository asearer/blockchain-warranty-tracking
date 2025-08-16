/blockchain_warranty_tracking/frontend/src/test/warranty.integration.test.js
/**
 * WarrantyChain Frontend Integration & Component Tests
 * Covers: Registration, Viewing, Transfer, Dashboard, and Error Handling
 * Uses: @testing-library/react, jest, msw (mock service worker), wagmi (mock web3)
 */

import React from "react";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { BrowserRouter } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { WagmiConfig, createConfig } from "wagmi";
import { polygonMumbai } from "wagmi/chains";
import { MockConnector } from "@wagmi/core/connectors/mock";
import { rest } from "msw";
import { setupServer } from "msw/node";
import App from "../App";

// Mock API endpoints
const mockWarrantyId = "0xabcdef1234567890abcdef1234567890abcdef1234567890abcdef1234567890";
const mockOwner = "0x1234567890123456789012345678901234567890";
const mockNewOwner = "0x9876543210987654321098765432109876543210";
const mockWarranty = {
  warrantyId: mockWarrantyId,
  owner: mockOwner,
  startTimestamp: "1701432000",
  endTimestamp: "1732968000",
  metadataURI: "ipfs://QmTestHash123",
  isActive: true,
  startDate: "2023-12-01T10:00:00.000Z",
  endDate: "2024-12-01T10:00:00.000Z",
  productName: "MacBook Pro 16",
  manufacturer: "Apple"
};

const server = setupServer(
  rest.post("/api/register", async (req, res, ctx) => {
    return res(
      ctx.status(201),
      ctx.json({
        success: true,
        warrantyId: mockWarrantyId,
        transactionHash: "0x9876543210987654321098765432109876543210987654321098765432109876",
        metadataURI: mockWarranty.metadataURI,
        blockNumber: 12345678,
        gasUsed: "89234",
        metadata: {
          serial: "ABC123456",
          productName: "MacBook Pro 16",
          manufacturer: "Apple",
          registeredAt: "2023-12-01T10:00:00.000Z",
          owner: mockOwner,
          startTimestamp: 1701432000,
          endTimestamp: 1732968000
        }
      })
    );
  }),
  rest.get("/api/warranty/:id", (req, res, ctx) => {
    if (req.params.id === mockWarrantyId) {
      return res(ctx.status(200), ctx.json(mockWarranty));
    }
    return res(ctx.status(404), ctx.json({ error: "Warranty not found" }));
  }),
  rest.post("/api/transfer", async (req, res, ctx) => {
    const { warrantyId, newOwner } = await req.json();
    if (warrantyId === mockWarrantyId && newOwner === mockNewOwner) {
      return res(
        ctx.status(200),
        ctx.json({
          success: true,
          warrantyId,
          newOwner,
          transactionHash: "0x1111222233334444555566667777888899990000aaaabbbbccccddddeeeeffff",
          blockNumber: 12345679,
          gasUsed: "45123"
        })
      );
    }
    return res(ctx.status(400), ctx.json({ error: "Invalid transfer" }));
  }),
  rest.get("/api/warranties/owner/:address", (req, res, ctx) => {
    if (req.params.address === mockOwner) {
      return res(
        ctx.status(200),
        ctx.json({
          owner: mockOwner,
          warranties: [
            {
              warrantyId: mockWarrantyId,
              productName: "MacBook Pro 16",
              isActive: true,
              endDate: "2024-12-01T10:00:00.000Z"
            }
          ],
          message: "Event indexing not implemented in this version."
        })
      );
    }
    return res(
      ctx.status(200),
      ctx.json({
        owner: req.params.address,
        warranties: [],
        message: "Event indexing not implemented in this version."
      })
    );
  }),
  rest.get("/api/contract-info", (req, res, ctx) => {
    return res(
      ctx.status(200),
      ctx.json({
        contractAddress: "0x1234567890123456789012345678901234567890",
        network: { name: "polygonMumbai", chainId: "80001" },
        deployer: mockOwner,
        deployerBalance: "10.0",
        blockNumber: 12345678
      })
    );
  })
);

// Mock wagmi config for wallet connection
const mockConfig = createConfig({
  autoConnect: true,
  connectors: [
    new MockConnector({
      chains: [polygonMumbai],
      options: {
        signer: {
          getAddress: async () => mockOwner
        }
      }
    })
  ],
  publicClient: { chain: polygonMumbai }
});

function renderWithProviders(ui) {
  const queryClient = new QueryClient();
  return render(
    <WagmiConfig config={mockConfig}>
      <QueryClientProvider client={queryClient}>
        <BrowserRouter>{ui}</BrowserRouter>
      </QueryClientProvider>
    </WagmiConfig>
  );
}

beforeAll(() => server.listen());
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

describe("WarrantyChain Frontend Integration", () => {
  test("renders home page and navigation", () => {
    renderWithProviders(<App />);
    expect(screen.getByText(/WarrantyChain/i)).toBeInTheDocument();
    expect(screen.getByText(/Register Warranty/i)).toBeInTheDocument();
    expect(screen.getByText(/My Warranties/i)).toBeInTheDocument();
    expect(screen.getByText(/Dashboard/i)).toBeInTheDocument();
    expect(screen.getByText(/Blockchain Warranty Tracking/i)).toBeInTheDocument();
  });

  test("registers a new warranty (happy path)", async () => {
    renderWithProviders(<App />);
    fireEvent.click(screen.getByText(/Register Warranty/i));
    await waitFor(() => expect(screen.getByText(/Register Your Warranty/i)).toBeInTheDocument());

    // Fill form fields (simulate user input)
    fireEvent.change(screen.getByLabelText(/Serial Number/i), { target: { value: "ABC123456" } });
    fireEvent.change(screen.getByLabelText(/Product Name/i), { target: { value: "MacBook Pro 16" } });
    fireEvent.change(screen.getByLabelText(/Manufacturer/i), { target: { value: "Apple" } });
    fireEvent.change(screen.getByLabelText(/Start Date/i), { target: { value: "2023-12-01" } });
    fireEvent.change(screen.getByLabelText(/End Date/i), { target: { value: "2024-12-01" } });

    // Simulate file upload
    const file = new File(["dummy content"], "receipt.jpg", { type: "image/jpeg" });
    const fileInput = screen.getByLabelText(/Upload Receipt/i);
    fireEvent.change(fileInput, { target: { files: [file] } });

    // Submit form
    fireEvent.click(screen.getByRole("button", { name: /Register Warranty/i }));

    // Wait for success toast or confirmation
    await waitFor(() =>
      expect(screen.getByText(/Warranty registered successfully/i)).toBeInTheDocument()
    );
    // Should redirect or show warranty details
    expect(screen.getByText(/MacBook Pro 16/i)).toBeInTheDocument();
    expect(screen.getByText(/Apple/i)).toBeInTheDocument();
    expect(screen.getByText(/Active/i)).toBeInTheDocument();
  });

  test("views warranty details", async () => {
    renderWithProviders(<App />);
    // Navigate directly to warranty details page
    window.history.pushState({}, "Warranty Details", `/warranty/${mockWarrantyId}`);
    await waitFor(() => expect(screen.getByText(/Warranty Details/i)).toBeInTheDocument());
    expect(screen.getByText(/MacBook Pro 16/i)).toBeInTheDocument();
    expect(screen.getByText(/Apple/i)).toBeInTheDocument();
    expect(screen.getByText(/Active/i)).toBeInTheDocument();
    expect(screen.getByText(/Expires/i)).toBeInTheDocument();
  });

  test("transfers warranty ownership", async () => {
    renderWithProviders(<App />);
    fireEvent.click(screen.getByText(/Transfer Warranty/i));
    await waitFor(() => expect(screen.getByText(/Transfer Warranty Ownership/i)).toBeInTheDocument());

    // Fill in warranty ID and new owner address
    fireEvent.change(screen.getByLabelText(/Warranty ID/i), { target: { value: mockWarrantyId } });
    fireEvent.change(screen.getByLabelText(/New Owner Address/i), { target: { value: mockNewOwner } });

    fireEvent.click(screen.getByRole("button", { name: /Transfer/i }));

    await waitFor(() =>
      expect(screen.getByText(/Warranty transferred successfully/i)).toBeInTheDocument()
    );
    expect(screen.getByText(new RegExp(mockNewOwner.slice(0, 8), "i"))).toBeInTheDocument();
  });

  test("shows user's warranties in dashboard", async () => {
    renderWithProviders(<App />);
    fireEvent.click(screen.getByText(/My Warranties/i));
    await waitFor(() => expect(screen.getByText(/Your Warranties/i)).toBeInTheDocument());
    expect(screen.getByText(/MacBook Pro 16/i)).toBeInTheDocument();
    expect(screen.getByText(/Active/i)).toBeInTheDocument();
  });

  test("handles warranty not found error", async () => {
    renderWithProviders(<App />);
    window.history.pushState({}, "Warranty Details", `/warranty/0xnotfound`);
    await waitFor(() => expect(screen.getByText(/Warranty Not Found/i)).toBeInTheDocument());
    expect(screen.getByText(/could not find/i)).toBeInTheDocument();
  });

  test("handles API/network error gracefully", async () => {
    server.use(
      rest.get("/api/warranty/:id", (req, res, ctx) => {
        return res(ctx.status(500), ctx.json({ error: "Internal server error" }));
      })
    );
    renderWithProviders(<App />);
    window.history.pushState({}, "Warranty Details", `/warranty/${mockWarrantyId}`);
    await waitFor(() => expect(screen.getByText(/Error/i)).toBeInTheDocument());
    expect(screen.getByText(/Internal server error/i)).toBeInTheDocument();
  });

  test("shows contract info in dashboard", async () => {
    renderWithProviders(<App />);
    fireEvent.click(screen.getByText(/Dashboard/i));
    await waitFor(() => expect(screen.getByText(/Contract Information/i)).toBeInTheDocument());
    expect(screen.getByText(/polygonMumbai/i)).toBeInTheDocument();
    expect(screen.getByText(/0x1234567890123456789012345678901234567890/i)).toBeInTheDocument();
  });

  test("wallet connect/disconnect flow", async () => {
    renderWithProviders(<App />);
    // Simulate wallet connect button
    const connectBtn = screen.getAllByRole("button", { name: /Connect/i })[0];
    fireEvent.click(connectBtn);
    await waitFor(() => expect(screen.getByText(/Wallet connected successfully/i)).toBeInTheDocument());
    // Should show wallet address
    expect(screen.getByText(new RegExp(mockOwner.slice(0, 6), "i"))).toBeInTheDocument();

    // Disconnect
    const disconnectBtn = screen.getByRole("button", { name: /Disconnect Wallet/i });
    fireEvent.click(disconnectBtn);
    await waitFor(() => expect(screen.getByText(/Wallet disconnected/i)).toBeInTheDocument());
  });

  test("renders 404 page for unknown route", () => {
    renderWithProviders(<App />);
    window.history.pushState({}, "Not Found", "/some/unknown/route");
    expect(screen.getByText(/Page Not Found/i)).toBeInTheDocument();
  });
});

describe("WarrantyChain Frontend Edge Cases & Error Boundaries", () => {
  test("shows loading state during API fetch", async () => {
    renderWithProviders(<App />);
    fireEvent.click(screen.getByText(/My Warranties/i));
    // Should show loading spinner or skeleton
    expect(screen.getByTestId("loading-spinner") || screen.getByText(/Loading/i)).toBeTruthy();
    await waitFor(() => expect(screen.getByText(/Your Warranties/i)).toBeInTheDocument());
  });

  test("handles wallet disconnect gracefully", async () => {
    renderWithProviders(<App />);
    // Simulate wallet connect
    const connectBtn = screen.getAllByRole("button", { name: /Connect/i })[0];
    fireEvent.click(connectBtn);
    await waitFor(() => expect(screen.getByText(/Wallet connected successfully/i)).toBeInTheDocument());
    // Disconnect
    const disconnectBtn = screen.getByRole("button", { name: /Disconnect Wallet/i });
    fireEvent.click(disconnectBtn);
    await waitFor(() => expect(screen.getByText(/Wallet disconnected/i)).toBeInTheDocument());
    // Should prompt to connect again
    expect(screen.getAllByRole("button", { name: /Connect/i }).length).toBeGreaterThan(0);
  });

  test("renders error boundary on component crash", async () => {
    // Mock a component to throw
    const BrokenComponent = () => {
      throw new Error("Test crash");
    };
    function AppWithCrash() {
      return (
        <WagmiConfig config={mockConfig}>
          <QueryClientProvider client={new QueryClient()}>
            <BrowserRouter>
              <React.Suspense fallback={<div>Loading...</div>}>
                <BrokenComponent />
              </React.Suspense>
            </BrowserRouter>
          </QueryClientProvider>
        </WagmiConfig>
      );
    }
    render(<AppWithCrash />);
    expect(screen.getByText(/Something went wrong/i)).toBeInTheDocument();
    expect(screen.getByText(/Test crash/i)).toBeInTheDocument();
  });

  test("handles unsupported browser (no window.ethereum)", async () => {
    const originalEthereum = window.ethereum;
    delete window.ethereum;
    renderWithProviders(<App />);
    fireEvent.click(screen.getByText(/Register Warranty/i));
    // Should show a warning or fallback for missing wallet provider
    expect(
      screen.getByText(/No Web3 wallet detected|Install MetaMask|wallet not found/i)
    ).toBeTruthy();
    window.ethereum = originalEthereum;
  });

  test("handles ambiguous/missing API data gracefully", async () => {
    server.use(
      rest.get("/api/warranties/owner/:address", (req, res, ctx) => {
        return res(ctx.status(200), ctx.json({ owner: req.params.address }));
      })
    );
    renderWithProviders(<App />);
    fireEvent.click(screen.getByText(/My Warranties/i));
    await waitFor(() => expect(screen.getByText(/No warranties found|No data/i)).toBeInTheDocument());
  });

  test("handles network timeout or slow API", async () => {
    server.use(
      rest.get("/api/warranty/:id", (req, res, ctx) => {
        return res(ctx.delay(2000), ctx.status(200), ctx.json(mockWarranty));
      })
    );
    renderWithProviders(<App />);
    window.history.pushState({}, "Warranty Details", `/warranty/${mockWarrantyId}`);
    // Should show loading spinner during delay
    expect(screen.getByTestId("loading-spinner") || screen.getByText(/Loading/i)).toBeTruthy();
    await waitFor(() => expect(screen.getByText(/Warranty Details/i)).toBeInTheDocument(), { timeout: 3000 });
  });

  test("handles file upload errors (unsupported type)", async () => {
    renderWithProviders(<App />);
    fireEvent.click(screen.getByText(/Register Warranty/i));
    await waitFor(() => expect(screen.getByText(/Register Your Warranty/i)).toBeInTheDocument());
    const file = new File(["dummy"], "receipt.exe", { type: "application/x-msdownload" });
    const fileInput = screen.getByLabelText(/Upload Receipt/i);
    fireEvent.change(fileInput, { target: { files: [file] } });
    fireEvent.click(screen.getByRole("button", { name: /Register Warranty/i }));
    await waitFor(() =>
      expect(screen.getByText(/Only images and PDFs are allowed|unsupported file/i)).toBeInTheDocument()
    );
  });

  test("handles large file upload error", async () => {
    renderWithProviders(<App />);
    fireEvent.click(screen.getByText(/Register Warranty/i));
    await waitFor(() => expect(screen.getByText(/Register Your Warranty/i)).toBeInTheDocument());
    const largeFile = new File([new ArrayBuffer(11 * 1024 * 1024)], "large.jpg", { type: "image/jpeg" });
    const fileInput = screen.getByLabelText(/Upload Receipt/i);
    fireEvent.change(fileInput, { target: { files: [largeFile] } });
    fireEvent.click(screen.getByRole("button", { name: /Register Warranty/i }));
    await waitFor(() =>
      expect(screen.getByText(/File too large|Maximum size/i)).toBeInTheDocument()
    );
  });
});
