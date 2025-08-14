import React, { Suspense } from "react";
import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ToastContainer } from "react-toastify";
import { ErrorBoundary } from "react-error-boundary";
import { HelmetProvider } from "react-helmet-async";

// Web3 providers
import { WagmiConfig, createConfig, configureChains } from "wagmi";
import { polygon, polygonMumbai, sepolia, localhost } from "wagmi/chains";
import { publicProvider } from "wagmi/providers/public";
import { infuraProvider } from "wagmi/providers/infura";
import { alchemyProvider } from "wagmi/providers/alchemy";
import { MetaMaskConnector } from "wagmi/connectors/metaMask";
import { WalletConnectConnector } from "wagmi/connectors/walletConnect";
import { InjectedConnector } from "wagmi/connectors/injected";

// Components
import Header from "./components/layout/Header";
import Footer from "./components/layout/Footer";
import LoadingSpinner from "./components/common/LoadingSpinner";
import ErrorFallback from "./components/common/ErrorFallback";

// Pages
import Home from "./pages/Home";
import RegisterWarranty from "./pages/RegisterWarranty";
import ViewWarranty from "./pages/ViewWarranty";
import TransferWarranty from "./pages/TransferWarranty";
import MyWarranties from "./pages/MyWarranties";
import Dashboard from "./pages/Dashboard";
import NotFound from "./pages/NotFound";

// Styles
import "./styles/globals.css";
import "react-toastify/dist/ReactToastify.css";

// Create a client
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      retry: 1,
      staleTime: 5 * 60 * 1000, // 5 minutes
    },
  },
});

// Configure chains and providers
const { chains, publicClient, webSocketPublicClient } = configureChains(
  [
    polygon,
    polygonMumbai,
    sepolia,
    ...(process.env.NODE_ENV === "development" ? [localhost] : []),
  ],
  [
    infuraProvider({ apiKey: process.env.REACT_APP_INFURA_PROJECT_ID || "" }),
    alchemyProvider({ apiKey: process.env.REACT_APP_ALCHEMY_API_KEY || "" }),
    publicProvider(),
  ],
);

// Configure wagmi
const config = createConfig({
  autoConnect: true,
  connectors: [
    new MetaMaskConnector({ chains }),
    new WalletConnectConnector({
      chains,
      options: {
        projectId: process.env.REACT_APP_WALLETCONNECT_PROJECT_ID || "",
      },
    }),
    new InjectedConnector({
      chains,
      options: {
        name: "Injected",
        shimDisconnect: true,
      },
    }),
  ],
  publicClient,
  webSocketPublicClient,
});

// Main App Component
function App() {
  return (
    <ErrorBoundary
      FallbackComponent={ErrorFallback}
      onError={(error, errorInfo) => {
        console.error("App Error:", error);
        console.error("Error Info:", errorInfo);
      }}
    >
      <HelmetProvider>
        <WagmiConfig config={config}>
          <QueryClientProvider client={queryClient}>
            <Router>
              <div className="app">
                <Header />
                <main className="main-content">
                  <Suspense fallback={<LoadingSpinner />}>
                    <Routes>
                      <Route path="/" element={<Home />} />
                      <Route path="/register" element={<RegisterWarranty />} />
                      <Route path="/warranty/:id" element={<ViewWarranty />} />
                      <Route path="/transfer" element={<TransferWarranty />} />
                      <Route path="/my-warranties" element={<MyWarranties />} />
                      <Route path="/dashboard" element={<Dashboard />} />
                      <Route path="*" element={<NotFound />} />
                    </Routes>
                  </Suspense>
                </main>
                <Footer />
                <ToastContainer
                  position="top-right"
                  autoClose={5000}
                  hideProgressBar={false}
                  newestOnTop={false}
                  closeOnClick
                  rtl={false}
                  pauseOnFocusLoss
                  draggable
                  pauseOnHover
                  theme="light"
                />
              </div>
            </Router>
          </QueryClientProvider>
        </WagmiConfig>
      </HelmetProvider>
    </ErrorBoundary>
  );
}

export default App;
