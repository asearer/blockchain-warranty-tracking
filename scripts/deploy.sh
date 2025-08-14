#!/bin/bash

# WarrantyChain Deployment Script
# This script automates the deployment of the complete blockchain warranty tracking system

set -e  # Exit on any error

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Configuration
PROJECT_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
TIMESTAMP=$(date +%Y%m%d_%H%M%S)
LOG_FILE="$PROJECT_ROOT/deployment_$TIMESTAMP.log"

# Default values
NETWORK="localhost"
ENVIRONMENT="development"
SKIP_TESTS=false
SKIP_AI=false
BUILD_FRONTEND=true
DEPLOY_CONTRACTS=true

# Function to print colored output
print_status() {
    echo -e "${GREEN}[INFO]${NC} $1" | tee -a "$LOG_FILE"
}

print_warning() {
    echo -e "${YELLOW}[WARN]${NC} $1" | tee -a "$LOG_FILE"
}

print_error() {
    echo -e "${RED}[ERROR]${NC} $1" | tee -a "$LOG_FILE"
}

print_header() {
    echo -e "${BLUE}[DEPLOY]${NC} $1" | tee -a "$LOG_FILE"
}

# Function to check if command exists
command_exists() {
    command -v "$1" >/dev/null 2>&1
}

# Function to check prerequisites
check_prerequisites() {
    print_header "Checking prerequisites..."

    local missing_deps=()

    if ! command_exists node; then
        missing_deps+="node"
    else
        NODE_VERSION=$(node --version | cut -d'v' -f2 | cut -d'.' -f1)
        if [ "$NODE_VERSION" -lt 18 ]; then
            print_error "Node.js version 18+ required. Found version: $(node --version)"
            exit 1
        fi
        print_status "Node.js version: $(node --version)"
    fi

    if ! command_exists npm; then
        missing_deps+="npm"
    else
        print_status "npm version: $(npm --version)"
    fi

    if ! command_exists python3; then
        missing_deps+="python3"
    else
        PYTHON_VERSION=$(python3 --version | cut -d' ' -f2 | cut -d'.' -f1-2)
        print_status "Python version: $(python3 --version)"
    fi

    if ! command_exists git; then
        missing_deps+="git"
    else
        print_status "Git version: $(git --version)"
    fi

    if [ ${#missing_deps[@]} -ne 0 ]; then
        print_error "Missing required dependencies: ${missing_deps[*]}"
        print_error "Please install missing dependencies and try again."
        exit 1
    fi

    print_status "All prerequisites satisfied"
}

# Function to display usage
usage() {
    cat << EOF
WarrantyChain Deployment Script

Usage: $0 [OPTIONS]

OPTIONS:
    -n, --network NETWORK       Target network (localhost, mumbai, polygon, sepolia) [default: localhost]
    -e, --environment ENV       Environment (development, staging, production) [default: development]
    -s, --skip-tests           Skip running tests
    -a, --skip-ai              Skip AI component setup
    -c, --skip-contracts       Skip smart contract deployment
    -f, --skip-frontend        Skip frontend build
    -h, --help                 Show this help message

EXAMPLES:
    $0                         # Deploy to localhost with default settings
    $0 -n mumbai -e staging    # Deploy to Mumbai testnet for staging
    $0 -n polygon -e production --skip-tests  # Production deployment without tests
    $0 --skip-ai --skip-frontend  # Deploy only backend and contracts

NETWORKS:
    localhost                  Local Hardhat network
    mumbai                     Polygon Mumbai testnet
    polygon                    Polygon mainnet
    sepolia                    Ethereum Sepolia testnet

ENVIRONMENTS:
    development                Local development setup
    staging                    Staging environment
    production                 Production deployment

EOF
}

# Parse command line arguments
parse_args() {
    while [[ $# -gt 0 ]]; do
        case $1 in
            -n|--network)
                NETWORK="$2"
                shift 2
                ;;
            -e|--environment)
                ENVIRONMENT="$2"
                shift 2
                ;;
            -s|--skip-tests)
                SKIP_TESTS=true
                shift
                ;;
            -a|--skip-ai)
                SKIP_AI=true
                shift
                ;;
            -c|--skip-contracts)
                DEPLOY_CONTRACTS=false
                shift
                ;;
            -f|--skip-frontend)
                BUILD_FRONTEND=false
                shift
                ;;
            -h|--help)
                usage
                exit 0
                ;;
            *)
                print_error "Unknown option: $1"
                usage
                exit 1
                ;;
        esac
    done
}

# Function to setup environment files
setup_environment() {
    print_header "Setting up environment configuration..."

    # Backend environment
    if [ ! -f "$PROJECT_ROOT/backend/.env" ]; then
        if [ -f "$PROJECT_ROOT/backend/.env.example" ]; then
            cp "$PROJECT_ROOT/backend/.env.example" "$PROJECT_ROOT/backend/.env"
            print_warning "Created backend/.env from example. Please configure it with your settings."
        else
            print_error "backend/.env.example not found. Cannot create environment file."
            exit 1
        fi
    fi

    # Frontend environment
    if [ ! -f "$PROJECT_ROOT/frontend/.env" ]; then
        if [ -f "$PROJECT_ROOT/frontend/.env.example" ]; then
            cp "$PROJECT_ROOT/frontend/.env.example" "$PROJECT_ROOT/frontend/.env"
            print_warning "Created frontend/.env from example. Please configure it with your settings."
        else
            print_error "frontend/.env.example not found. Cannot create environment file."
            exit 1
        fi
    fi

    # Contracts environment
    if [ ! -f "$PROJECT_ROOT/contracts/.env" ]; then
        if [ -f "$PROJECT_ROOT/contracts/.env.example" ]; then
            cp "$PROJECT_ROOT/contracts/.env.example" "$PROJECT_ROOT/contracts/.env"
            print_warning "Created contracts/.env from example. Please configure it with your settings."
        else
            print_error "contracts/.env.example not found. Cannot create environment file."
            exit 1
        fi
    fi

    print_status "Environment files configured"
}

# Function to install dependencies
install_dependencies() {
    print_header "Installing project dependencies..."

    # Install contract dependencies
    print_status "Installing smart contract dependencies..."
    cd "$PROJECT_ROOT/contracts"
    npm ci --silent

    # Install backend dependencies
    print_status "Installing backend dependencies..."
    cd "$PROJECT_ROOT/backend"
    npm ci --silent

    # Install frontend dependencies
    if [ "$BUILD_FRONTEND" = true ]; then
        print_status "Installing frontend dependencies..."
        cd "$PROJECT_ROOT/frontend"
        npm ci --silent
    fi

    # Install AI dependencies
    if [ "$SKIP_AI" = false ]; then
        print_status "Installing AI component dependencies..."
        cd "$PROJECT_ROOT/ai"

        # Create virtual environment if it doesn't exist
        if [ ! -d "venv" ]; then
            python3 -m venv venv
        fi

        # Activate virtual environment and install dependencies
        source venv/bin/activate
        pip install --quiet --upgrade pip
        pip install --quiet -r requirements.txt

        # Download spaCy model
        python -m spacy download en_core_web_sm --quiet || print_warning "Failed to download spaCy model"
        deactivate
    fi

    print_status "Dependencies installed successfully"
}

# Function to run tests
run_tests() {
    if [ "$SKIP_TESTS" = true ]; then
        print_warning "Skipping tests as requested"
        return
    fi

    print_header "Running project tests..."

    # Test smart contracts
    print_status "Running smart contract tests..."
    cd "$PROJECT_ROOT/contracts"
    npm test || {
        print_error "Smart contract tests failed"
        exit 1
    }

    # Test backend
    print_status "Running backend tests..."
    cd "$PROJECT_ROOT/backend"
    if [ -f "package.json" ] && npm run test --silent 2>/dev/null; then
        npm test || print_warning "Backend tests failed or not configured"
    else
        print_warning "Backend tests not configured"
    fi

    # Test frontend
    if [ "$BUILD_FRONTEND" = true ]; then
        print_status "Running frontend tests..."
        cd "$PROJECT_ROOT/frontend"
        if [ -f "package.json" ] && npm run test --silent --dry-run 2>/dev/null; then
            CI=true npm test -- --coverage --watchAll=false || print_warning "Frontend tests failed or not configured"
        else
            print_warning "Frontend tests not configured"
        fi
    fi

    print_status "Tests completed"
}

# Function to start local blockchain
start_local_blockchain() {
    if [ "$NETWORK" != "localhost" ]; then
        return
    fi

    print_header "Starting local blockchain..."
    cd "$PROJECT_ROOT/contracts"

    # Check if Hardhat node is already running
    if curl -s http://localhost:8545 >/dev/null 2>&1; then
        print_status "Local blockchain already running"
        return
    fi

    # Start Hardhat node in background
    print_status "Starting Hardhat node..."
    npm run node > hardhat-node.log 2>&1 &
    HARDHAT_PID=$!

    # Wait for node to start
    for i in {1..30}; do
        if curl -s http://localhost:8545 >/dev/null 2>&1; then
            print_status "Local blockchain started (PID: $HARDHAT_PID)"
            echo $HARDHAT_PID > hardhat-node.pid
            return
        fi
        sleep 1
    done

    print_error "Failed to start local blockchain"
    exit 1
}

# Function to deploy smart contracts
deploy_contracts() {
    if [ "$DEPLOY_CONTRACTS" = false ]; then
        print_warning "Skipping smart contract deployment as requested"
        return
    fi

    print_header "Deploying smart contracts to $NETWORK..."
    cd "$PROJECT_ROOT/contracts"

    # Compile contracts first
    print_status "Compiling smart contracts..."
    npm run compile || {
        print_error "Contract compilation failed"
        exit 1
    }

    # Deploy contracts
    print_status "Deploying contracts to $NETWORK..."
    npm run deploy:$NETWORK || {
        print_error "Contract deployment failed"
        exit 1
    }

    # Verify contracts (skip for localhost)
    if [ "$NETWORK" != "localhost" ] && [ "$ENVIRONMENT" = "production" ]; then
        print_status "Verifying contracts on block explorer..."
        npm run verify:$NETWORK || print_warning "Contract verification failed"
    fi

    print_status "Smart contracts deployed successfully"
}

# Function to build frontend
build_frontend() {
    if [ "$BUILD_FRONTEND" = false ]; then
        print_warning "Skipping frontend build as requested"
        return
    fi

    print_header "Building frontend application..."
    cd "$PROJECT_ROOT/frontend"

    # Update environment with deployed contract address if available
    if [ -f "$PROJECT_ROOT/contracts/src/contract-config.json" ]; then
        CONTRACT_ADDRESS=$(jq -r '.address' "$PROJECT_ROOT/contracts/src/contract-config.json")
        if [ "$CONTRACT_ADDRESS" != "null" ]; then
            print_status "Updating frontend with contract address: $CONTRACT_ADDRESS"
            echo "REACT_APP_CONTRACT_ADDRESS=$CONTRACT_ADDRESS" >> .env
        fi
    fi

    # Build application
    print_status "Building React application..."
    npm run build || {
        print_error "Frontend build failed"
        exit 1
    }

    print_status "Frontend built successfully"
}

# Function to start services
start_services() {
    print_header "Starting application services..."

    # Create logs directory
    mkdir -p "$PROJECT_ROOT/logs"

    # Start backend service
    print_status "Starting backend service..."
    cd "$PROJECT_ROOT/backend"

    if [ "$ENVIRONMENT" = "development" ]; then
        npm run dev > "$PROJECT_ROOT/logs/backend.log" 2>&1 &
        BACKEND_PID=$!
        echo $BACKEND_PID > "$PROJECT_ROOT/logs/backend.pid"
        print_status "Backend service started (PID: $BACKEND_PID)"
    else
        print_status "For production, please start the backend service manually with: npm start"
    fi

    # Start AI service (if enabled)
    if [ "$SKIP_AI" = false ] && [ "$ENVIRONMENT" = "development" ]; then
        print_status "AI service ready for use"
        print_status "Use: cd ai && source venv/bin/activate && python receipt_extractor.py"
    fi

    print_status "Services configured successfully"
}

# Function to create deployment summary
create_deployment_summary() {
    print_header "Creating deployment summary..."

    SUMMARY_FILE="$PROJECT_ROOT/deployment-summary-$TIMESTAMP.txt"

    cat > "$SUMMARY_FILE" << EOF
WarrantyChain Deployment Summary
================================

Deployment Date: $(date)
Environment: $ENVIRONMENT
Network: $NETWORK
Deployment Log: $LOG_FILE

Components Deployed:
EOF

    if [ "$DEPLOY_CONTRACTS" = true ]; then
        echo "✅ Smart Contracts" >> "$SUMMARY_FILE"
        if [ -f "$PROJECT_ROOT/contracts/src/contract-config.json" ]; then
            echo "   Contract Address: $(jq -r '.address' "$PROJECT_ROOT/contracts/src/contract-config.json")" >> "$SUMMARY_FILE"
        fi
    else
        echo "❌ Smart Contracts (skipped)" >> "$SUMMARY_FILE"
    fi

    echo "✅ Backend API" >> "$SUMMARY_FILE"

    if [ "$BUILD_FRONTEND" = true ]; then
        echo "✅ Frontend Application" >> "$SUMMARY_FILE"
    else
        echo "❌ Frontend Application (skipped)" >> "$SUMMARY_FILE"
    fi

    if [ "$SKIP_AI" = false ]; then
        echo "✅ AI/ML Component" >> "$SUMMARY_FILE"
    else
        echo "❌ AI/ML Component (skipped)" >> "$SUMMARY_FILE"
    fi

    cat >> "$SUMMARY_FILE" << EOF

Access Information:
EOF

    if [ "$ENVIRONMENT" = "development" ]; then
        cat >> "$SUMMARY_FILE" << EOF
- Frontend: http://localhost:3000
- Backend API: http://localhost:3000/api
- Blockchain RPC: http://localhost:8545 (if using localhost network)

Next Steps:
1. Configure your Web3 wallet to use the appropriate network
2. Fund your wallet with test tokens (for testnets)
3. Access the application at http://localhost:3000
4. Check logs in the 'logs' directory for any issues

EOF
    else
        cat >> "$SUMMARY_FILE" << EOF
- Configure your production URLs
- Set up SSL certificates
- Configure production environment variables
- Set up monitoring and logging
- Configure backup procedures

EOF
    fi

    print_status "Deployment summary created: $SUMMARY_FILE"
}

# Function to cleanup on exit
cleanup() {
    print_status "Cleaning up..."

    # Kill background processes if running in development
    if [ "$ENVIRONMENT" = "development" ]; then
        if [ -f "$PROJECT_ROOT/logs/backend.pid" ]; then
            BACKEND_PID=$(cat "$PROJECT_ROOT/logs/backend.pid")
            if kill -0 $BACKEND_PID 2>/dev/null; then
                print_status "Stopping backend service (PID: $BACKEND_PID)"
                kill $BACKEND_PID
                rm "$PROJECT_ROOT/logs/backend.pid"
            fi
        fi

        if [ -f "$PROJECT_ROOT/contracts/hardhat-node.pid" ]; then
            HARDHAT_PID=$(cat "$PROJECT_ROOT/contracts/hardhat-node.pid")
            if kill -0 $HARDHAT_PID 2>/dev/null; then
                print_status "Stopping Hardhat node (PID: $HARDHAT_PID)"
                kill $HARDHAT_PID
                rm "$PROJECT_ROOT/contracts/hardhat-node.pid"
            fi
        fi
    fi
}

# Function to handle script interruption
handle_interrupt() {
    print_warning "Deployment interrupted by user"
    cleanup
    exit 130
}

# Main deployment function
main() {
    print_header "Starting WarrantyChain deployment..."
    print_status "Deployment started at $(date)"
    print_status "Target network: $NETWORK"
    print_status "Environment: $ENVIRONMENT"
    print_status "Log file: $LOG_FILE"

    # Set up interrupt handler
    trap handle_interrupt INT TERM

    # Execute deployment steps
    check_prerequisites
    setup_environment
    install_dependencies
    run_tests
    start_local_blockchain
    deploy_contracts
    build_frontend
    start_services
    create_deployment_summary

    print_header "Deployment completed successfully!"
    print_status "Deployment finished at $(date)"

    if [ "$ENVIRONMENT" = "development" ]; then
        print_status "Your WarrantyChain application is now running:"
        print_status "Frontend: http://localhost:3000"
        print_status "Backend API: http://localhost:3000/api"
        print_status ""
        print_status "Press Ctrl+C to stop all services"

        # Wait for interrupt in development mode
        while true; do
            sleep 1
        done
    else
        print_status "Please refer to the deployment summary for next steps"
    fi
}

# Parse arguments and run main function
parse_args "$@"
main

# Set up cleanup on script exit
trap cleanup EXIT
