// SPDX-License-Identifier: MIT
pragma solidity 0.8.30;

contract AuditRegistry {
    error UnauthorizedWriter();
    error ZeroDigest();
    error AlreadyAnchored();

    address public immutable writer;
    mapping(bytes32 => uint256) public anchoredAt;

    event Anchored(bytes32 indexed digest);

    constructor(address authorizedWriter) {
        if (authorizedWriter == address(0)) revert UnauthorizedWriter();
        writer = authorizedWriter;
    }

    function anchor(bytes32 digest) external {
        if (msg.sender != writer) revert UnauthorizedWriter();
        if (digest == bytes32(0)) revert ZeroDigest();
        if (anchoredAt[digest] != 0) revert AlreadyAnchored();

        anchoredAt[digest] = block.number;
        emit Anchored(digest);
    }
}
