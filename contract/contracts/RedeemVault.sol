// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "@openzeppelin/contracts/access/Ownable.sol";

contract RedeemVault is Ownable {
    IERC20 public immutable token;
    uint256 public exchangeRate; // 1 토큰당 포인트 수

    event Deposited(address indexed user, uint256 amount, uint256 points);

    constructor(address tokenAddress, uint256 initialExchangeRate) {
        require(tokenAddress != address(0), "token=0");
        require(initialExchangeRate > 0, "rate=0");
        token = IERC20(tokenAddress);
        exchangeRate = initialExchangeRate;
    }

    function deposit(uint256 amount) external {
        require(amount > 0, "amount=0");
        require(
            token.transferFrom(msg.sender, address(this), amount),
            "transferFrom failed"
        );
        uint256 points = amount * exchangeRate;
        emit Deposited(msg.sender, amount, points);
    }

    function setExchangeRate(uint256 newRate) external onlyOwner {
        require(newRate > 0, "rate=0");
        exchangeRate = newRate;
    }
}


