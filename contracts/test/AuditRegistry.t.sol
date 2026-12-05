// SPDX-License-Identifier: MIT
pragma solidity 0.8.30;

import {AuditRegistry} from "../src/AuditRegistry.sol";

interface Vm {
    function expectRevert(bytes4 selector) external;
    function expectEmit(bool, bool, bool, bool, address emitter) external;
    function prank(address sender) external;
    function roll(uint256 blockNumber) external;
}

contract AuditRegistryTest {
    Vm private constant vm = Vm(address(uint160(uint256(keccak256("hevm cheat code")))));
    address private constant WRITER = address(0x1234);
    bytes32 private digest;
    AuditRegistry private registry;

    event Anchored(bytes32 indexed digest);

    function setUp() public {
        registry = new AuditRegistry(WRITER);
        digest = sha256("audit entry");
    }

    function testWriterRegistersDigestAndEmitsEvent() public {
        vm.roll(42);
        require(registry.writer() == WRITER);
        require(registry.anchoredAt(digest) == 0);
        vm.expectEmit(true, false, false, true, address(registry));
        emit Anchored(digest);
        vm.prank(WRITER);
        registry.anchor(digest);
        require(registry.anchoredAt(digest) == 42);
    }

    function testRejectsUnauthorizedWriter() public {
        vm.expectRevert(AuditRegistry.UnauthorizedWriter.selector);
        registry.anchor(digest);
    }

    function testRejectsZeroWriter() public {
        vm.expectRevert(AuditRegistry.UnauthorizedWriter.selector);
        new AuditRegistry(address(0));
    }

    function testRejectsZeroDigest() public {
        vm.expectRevert(AuditRegistry.ZeroDigest.selector);
        vm.prank(WRITER);
        registry.anchor(bytes32(0));
    }

    function testRejectsDuplicateDigest() public {
        vm.prank(WRITER);
        registry.anchor(digest);
        vm.expectRevert(AuditRegistry.AlreadyAnchored.selector);
        vm.prank(WRITER);
        registry.anchor(digest);
    }
}
