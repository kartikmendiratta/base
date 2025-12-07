import { expect } from "chai";
import { network } from "hardhat";
import type { BaseContract } from "ethers";

const { ethers } = await network.connect();

type PortfolioBattle = any;

// ---------------------------------------------------------
// 1. CUSTOM HELPERS (No Toolbox Dependency)
// ---------------------------------------------------------

// Helper: Move blockchain time forward (for testing durations)
const increaseTime = async (seconds: number) => {
    await ethers.provider.send("evm_increaseTime", [seconds]); 
    await ethers.provider.send("evm_mine", []);
  };

// Helper: Check for transaction reverts (works without chai-matchers)
const expectRevert = async (promise: Promise<any>, expectedErrorPart: string) => {
  try {
    await promise;
    expect.fail("Transaction should have reverted but succeeded");
  } catch (error: any) {
    const message = error.message || error.reason || error.data?.message || JSON.stringify(error);
    if (!message.toLowerCase().includes(expectedErrorPart.toLowerCase())) {
      console.log(`\nExpected Revert containing: '${expectedErrorPart}'`);
      console.log(`Received Error: ${message}\n`);
      throw new Error(`Wrong revert reason. See console for details.`);
    }
  }
};

// ---------------------------------------------------------
// 2. TEST SUITE
// ---------------------------------------------------------

describe("PortfolioBattle Smart Contract", function () {
  let portfolioBattle: PortfolioBattle;
  let owner: any, platformWallet: any, moderator: any;
  let challenger: any, opponent: any, voter1: any, voter2: any;

  // Addresses for verification
  let ownerAddr: string, moderatorAddr: string, challengerAddr: string;
  let opponentAddr: string, voter1Addr: string, voter2Addr: string;
  let platformAddr: string;

  // Constants
  const ENTRY_FEE = ethers.parseEther("1.0");
  const MONTH_IN_SECONDS = 30 * 24 * 60 * 60;

  // Runs before every single test ('it' block)
  beforeEach(async function () {
    [owner, platformWallet, moderator, challenger, opponent, voter1, voter2] = await ethers.getSigners();

    // Get string addresses
    ownerAddr = await owner.getAddress();
    platformAddr = await platformWallet.getAddress();
    moderatorAddr = await moderator.getAddress();
    challengerAddr = await challenger.getAddress();
    opponentAddr = await opponent.getAddress();
    voter1Addr = await voter1.getAddress();
    voter2Addr = await voter2.getAddress();

    // Deploy Contract
    portfolioBattle = (await ethers.deployContract("PortfolioBattle", [platformAddr])) as any;
    await portfolioBattle.waitForDeployment();
  });

  describe("1. Deployment & Config", function () {
    it("Should set the correct owner and platform wallet", async function () {
      expect(await portfolioBattle.owner()).to.equal(ownerAddr);
      expect(await portfolioBattle.platformWallet()).to.equal(platformAddr);
    });

    it("Should set initial votes per month to 5", async function () {
      expect(await portfolioBattle.votesPerMonth()).to.equal(5n);
    });
  });

  describe("2. Moderation & Portfolios", function () {
    it("Should allow owner to add a moderator", async function () {
      await portfolioBattle.addModerator(moderatorAddr);
      expect(await portfolioBattle.moderators(moderatorAddr)).to.equal(true);
    });

    it("Should allow users to create portfolios", async function () {
      await portfolioBattle.connect(challenger).createPortfolio("https://my-cool-portfolio.com");
      
      const p = await portfolioBattle.portfolios(challengerAddr);
      expect(p.portfolioUrl).to.equal("https://my-cool-portfolio.com");
      expect(p.isActive).to.equal(true);
      expect(p.isApproved).to.equal(false);
    });

    it("Should allow moderator to approve portfolios", async function () {
      // 1. Setup Moderator
      await portfolioBattle.addModerator(moderatorAddr);
      
      // 2. Create Portfolio
      await portfolioBattle.connect(challenger).createPortfolio("url");

      // 3. Approve
      await portfolioBattle.connect(moderator).approvePortfolio(challengerAddr);
      const p = await portfolioBattle.portfolios(challengerAddr);
      expect(p.isApproved).to.equal(true);
    });

    it("Should allow moderator to verify voters", async function () {
      await portfolioBattle.addModerator(moderatorAddr);
      await portfolioBattle.connect(moderator).verifyVoter(voter1Addr);
      expect(await portfolioBattle.verifiedVoters(voter1Addr)).to.equal(true);
    });
  });

  describe("3. Challenge Lifecycle", function () {
    // Helper to quickly setup approved portfolios
    async function setupApprovedUsers() {
      await portfolioBattle.addModerator(moderatorAddr);
      
      await portfolioBattle.connect(challenger).createPortfolio("c-url");
      await portfolioBattle.connect(moderator).approvePortfolio(challengerAddr);
      
      await portfolioBattle.connect(opponent).createPortfolio("o-url");
      await portfolioBattle.connect(moderator).approvePortfolio(opponentAddr);
    }

    it("Should create a challenge (Pending state)", async function () {
      await setupApprovedUsers();
      const duration = 3600; // 1 hour
      
      // Create Challenge
      await expect(portfolioBattle.connect(challenger).createChallenge(opponentAddr, BigInt(duration), { value: ENTRY_FEE }))
        .to.emit(portfolioBattle, "ChallengeCreated");

      // Check challenge counter
      expect(await portfolioBattle.challengeCounter()).to.equal(1n);
      
      // Check challenge data - struct is returned as tuple, access by index
      const challenge = await portfolioBattle.challenges(1n);
      expect(challenge[1]).to.equal(challengerAddr); // challenger is at index 1 (after challengeId)
      expect(challenge[3]).to.equal(ENTRY_FEE); // entryFee is at index 3
      expect(challenge[7]).to.equal(0n); // status = 0 (Pending)
    });

    it("Should allow opponent to accept challenge", async function () {
      await setupApprovedUsers();
      await portfolioBattle.connect(challenger).createChallenge(opponentAddr, BigInt(3600), { value: ENTRY_FEE });

      // Accept
      await expect(portfolioBattle.connect(opponent).acceptChallenge(1n, { value: ENTRY_FEE }))
        .to.emit(portfolioBattle, "ChallengeAccepted");

      const challenge = await portfolioBattle.challenges(1n);
      expect(challenge[7]).to.equal(1n); // status = 1 (Active)
      expect(challenge[8]).to.equal(true); // accepted is at index 8
    });

    it("Should allow challenger to cancel pending challenge and get refund", async function () {
      await setupApprovedUsers();
      await portfolioBattle.connect(challenger).createChallenge(opponentAddr, BigInt(3600), { value: ENTRY_FEE });

      // Cancel
      await portfolioBattle.connect(challenger).cancelChallenge(1n);

      // Check Status
      const challenge = await portfolioBattle.challenges(1n);
      // Note: Status field access may vary based on struct layout

      // Check Refund (Pending Withdrawal)
      const pending = await portfolioBattle.pendingWithdrawals(challengerAddr);
      expect(pending).to.equal(ENTRY_FEE);
    });
  });

  describe("4. Voting Logic", function () {
    async function setupActiveGame() {
      await portfolioBattle.addModerator(moderatorAddr);
      await portfolioBattle.connect(moderator).verifyVoter(voter1Addr);

      // Setup Portfolios
      await portfolioBattle.connect(challenger).createPortfolio("c");
      await portfolioBattle.connect(moderator).approvePortfolio(challengerAddr);
      await portfolioBattle.connect(opponent).createPortfolio("o");
      await portfolioBattle.connect(moderator).approvePortfolio(opponentAddr);

      // Start Game
      await portfolioBattle.connect(challenger).createChallenge(opponentAddr, BigInt(3600), { value: ENTRY_FEE });
      await portfolioBattle.connect(opponent).acceptChallenge(1n, { value: ENTRY_FEE });
    }

    it("Should allow verified voter to vote", async function () {
      await setupActiveGame();
      
      // Vote True (For Challenger)
      await expect(portfolioBattle.connect(voter1).vote(1n, true))
        .to.emit(portfolioBattle, "VoteCast")
        .withArgs(1n, true);

      expect(await portfolioBattle.hasVoted(1n, voter1Addr)).to.equal(true);
    });

    it("Should revert if unverified user tries to vote", async function () {
      await setupActiveGame();
      
      await expect(
        portfolioBattle.connect(voter2).vote(1n, true)
      ).to.be.revertedWith("Not a verified voter");
    });

    it("Should revert if voting twice", async function () {
      await setupActiveGame();
      await portfolioBattle.connect(voter1).vote(1n, true);

      await expect(
        portfolioBattle.connect(voter1).vote(1n, false)
      ).to.be.revertedWith("Already voted");
    });
  });

  describe("5. Winner & Financials", function () {
    async function setupCompletedVoting() {
      await portfolioBattle.addModerator(moderatorAddr);
      await portfolioBattle.connect(moderator).verifyVoter(voter1Addr);
      await portfolioBattle.connect(moderator).verifyVoter(voter2Addr);
      
      await portfolioBattle.connect(challenger).createPortfolio("c");
      await portfolioBattle.connect(moderator).approvePortfolio(challengerAddr);
      await portfolioBattle.connect(opponent).createPortfolio("o");
      await portfolioBattle.connect(moderator).approvePortfolio(opponentAddr);

      await portfolioBattle.connect(challenger).createChallenge(opponentAddr, BigInt(3600), { value: ENTRY_FEE });
      await portfolioBattle.connect(opponent).acceptChallenge(1n, { value: ENTRY_FEE });
    }

    it("Should calculate Challenger win correctly", async function () {
      await setupCompletedVoting();

      // Voter 1 votes Challenger
      await portfolioBattle.connect(voter1).vote(1, true);

      // Time Travel > Duration
      await increaseTime(3601);

      // Determine Winner
      await portfolioBattle.determineWinner(1n);

      // Check Prize Pool Math
      // Total = 2.0 ETH. Winner = 80% (1.6). Platform = 10% (0.2).
      const expectedPrize = ethers.parseEther("1.6");
      const expectedFee = ethers.parseEther("0.2");

      expect(await portfolioBattle.pendingWithdrawals(challengerAddr)).to.equal(expectedPrize);
      expect(await portfolioBattle.pendingWithdrawals(platformAddr)).to.equal(expectedFee);
    });

    it("Should handle TIE BREAKER (Last Voter Loses)", async function () {
      await setupCompletedVoting();

      // Voter 1 votes Challenger
      await portfolioBattle.connect(voter1).vote(1n, true);
      
      // Voter 2 votes Opponent (Tie 1-1). Voter 2 is LAST.
      // Logic: lastVoteForChallenger = false. 
      // Contract: If last vote NOT challenger, decrement opponent score.
      // Result: Challenger 1 - Opponent 0.
      await portfolioBattle.connect(voter2).vote(1n, false);

      await increaseTime(3601);
      await portfolioBattle.determineWinner(1n);

      const c = await portfolioBattle.challenges(1n);
      expect(c[11]).to.equal(1n); // challengerVotes at index 11
      expect(c[12]).to.equal(0n); // opponentVotes at index 12 (decremented due to tie breaker)
    });

    it("Should allow winning voters to claim rewards", async function () {
      await setupCompletedVoting();
      await portfolioBattle.connect(voter1).vote(1n, true); // Vote for winner
      await increaseTime(3601);
      await portfolioBattle.determineWinner(1n);

      // Pool = 5% of 2.0 ETH = 0.1 ETH.
      // 1 Winner Voter takes it all.
      const expectedReward = ethers.parseEther("0.1");

      await portfolioBattle.connect(voter1).claimVoterReward(1n);
      
      expect(await portfolioBattle.pendingWithdrawals(voter1Addr)).to.equal(expectedReward);
    });

    it("Should allow Moderator withdrawal (next month)", async function () {
      await setupCompletedVoting();
      // Moderator verified 2 voters -> 2 reviews.
      // Game finished -> Pot added.
      
      await portfolioBattle.connect(voter1).vote(1n, true);
      await increaseTime(3601);
      await portfolioBattle.determineWinner(1n);

      // Move to next month
      await increaseTime(MONTH_IN_SECONDS + 100);

      // Get month key for previous month
      const blockTime = await ethers.provider.send("eth_getBlockByNumber", ["latest", false]);
      const currentTimestamp = parseInt(blockTime.timestamp, 16);
      const prevMonthKey = BigInt(Math.floor((currentTimestamp - MONTH_IN_SECONDS) / MONTH_IN_SECONDS));

      // Withdraw
      const expectedModReward = ethers.parseEther("0.1"); // 5% of pool
      await portfolioBattle.connect(moderator).withdrawModeratorRewards(prevMonthKey);

      expect(await portfolioBattle.pendingWithdrawals(moderatorAddr)).to.equal(expectedModReward);
    });
  });
});