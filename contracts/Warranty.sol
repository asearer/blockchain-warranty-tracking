// SPDX-License-Identifier: MIT
pragma solidity ^0.8.17;

/// @title Warranty Registry
/// @notice Minimal warranty smart contract that stores warranty metadata and supports transfers.
/// @dev This is a simple example. In production you'll want access control, upgradeability, event indexing, and gas optimization.
contract WarrantyRegistry {
    struct Warranty {
        address owner;
        uint256 startTimestamp;
        uint256 endTimestamp;
        string metadataURI; // e.g. IPFS hash for receipt + terms
        bool exists;
    }

    mapping(bytes32 => Warranty) public warranties;

    event WarrantyRegistered(bytes32 indexed warrantyId, address indexed owner, uint256 startTimestamp, uint256 endTimestamp, string metadataURI);
    event WarrantyTransferred(bytes32 indexed warrantyId, address indexed from, address indexed to);

    /// @notice Register a warranty by id (e.g., hash of serial number + tx)
    function registerWarranty(bytes32 warrantyId, address owner, uint256 startTimestamp, uint256 endTimestamp, string calldata metadataURI) external {
        require(!warranties[warrantyId].exists, "Already registered");
        warranties[warrantyId] = Warranty(owner, startTimestamp, endTimestamp, metadataURI, true);
        emit WarrantyRegistered(warrantyId, owner, startTimestamp, endTimestamp, metadataURI);
    }

    /// @notice Transfer warranty ownership to `newOwner`
    function transferWarranty(bytes32 warrantyId, address newOwner) external {
        require(warranties[warrantyId].exists, "Not exist");
        require(msg.sender == warranties[warrantyId].owner, "Not owner");
        address prev = warranties[warrantyId].owner;
        warranties[warrantyId].owner = newOwner;
        emit WarrantyTransferred(warrantyId, prev, newOwner);
    }

    /// @notice View warranty
    function getWarranty(bytes32 warrantyId) external view returns (address owner, uint256 startTimestamp, uint256 endTimestamp, string memory metadataURI) {
        require(warranties[warrantyId].exists, "Not exist");
        Warranty storage w = warranties[warrantyId];
        return (w.owner, w.startTimestamp, w.endTimestamp, w.metadataURI);
    }
}
