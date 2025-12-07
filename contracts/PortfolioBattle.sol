// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

contract PortfolioBattle {
   
   uint256 private _status;
   uint256 private constant _NOT_ENTERED = 1;
   uint256 private constant _ENTERED = 2;

   address public owner;
   address public platformWallet;
   
   uint256 public votesPerMonth;
   uint256 public constant MONTH_IN_SECONDS = 30 days;

   constructor(address _platformWallet){
    require(_platformWallet != address(0),"invalid platformWallet");

    owner = msg.sender;
    platformWallet = _platformWallet;
    votesPerMonth = 5;
    _status = _NOT_ENTERED;
   }
   
   struct Portfolio {
       address owner;
       string portfolioUrl;
       uint256 timestamp;
       bool isActive;
       bool isApproved;
   }
   
   struct Vote {
       address voter;
       bool voteForChallenger;
       uint256 timestamp;
   }

   struct Challenge{
    uint256 challengeId;
    address challenger;
    address opponent;
    uint256 entryFee;
    uint256 duration;
    uint256 startTime;
    uint256 endTime;
    Status status;
    bool accepted;
    Portfolio challengerPortfolio;
    Portfolio opponentPortfolio;
    uint256 challengerVotes;
    uint256 opponentVotes;
    address lastVoter;           
    bool lastVoteForChallenger;  
   }

   enum Status{
    pending,
    Active,
    Completed,
    Cancelled
   }
    

   mapping(address => Portfolio) public portfolios;
   mapping(uint256 => Challenge) public challenges;
   mapping(address => uint256[]) public userChallenges;
   
   mapping(address => bool) public verifiedVoters; 
   mapping(uint256 => mapping(address => bool)) public hasVoted;
   mapping(uint256 => mapping(address => bool)) public voterVotedForChallenger;
   mapping(address => mapping(uint256 => uint256)) public votesUsedThisMonth;
   
   mapping(uint256 => uint256) private challengerVoteCounts;
   mapping(uint256 => uint256) private opponentVoteCounts;
   
   
   mapping(address => bool) public moderators;  
   uint256 public moderatorCount;
   mapping(address => mapping(uint256 => uint256)) public moderatorReviews;
   mapping(address => address[]) public moderatorReviewedVoters;
   mapping(address => mapping(address => bool)) public hasModeratorReviewed;
   mapping(address => uint256) public moderatorFlags;
   mapping(address => mapping(address => bool)) public hasModeratorFlagged;
   
   mapping(address => mapping(uint256 => uint256)) public voterRewards;
   uint256 public totalPlatformEarnings;
   mapping(uint256 => uint256) public platformEarningsByMonth;
   mapping(uint256 => uint256) public totalReviewsByMonth;
   
   mapping(uint256 => uint256) public challengeVoterRewardPool;
   mapping(uint256 => uint256) public challengeWinnerSideVoteCount;
   mapping(uint256 => bool) public challengeWinnerIsChallenger;
   mapping(address => uint256[]) public voterChallenges;
   mapping(uint256 => mapping(address => bool)) public voterClaimedReward;
   
   mapping(address => uint256) public pendingWithdrawals;
   
   event PortfolioCreated(address indexed user, string portfolioUrl);
   event PortfolioApproved(address indexed user);
   event ChallengeCreated(uint256 indexed challengeId, address indexed challenger, address indexed opponent);
   event ChallengeAccepted(uint256 indexed challengeId, address indexed opponent);
   event ChallengeCancelled(uint256 indexed challengeId, address indexed challenger);
   event VoteCast(uint256 indexed challengeId, bool voteForChallenger);
   event VotesRevealed(uint256 indexed challengeId, address[] voters, bool[] votes);
   event ChallengeCompleted(uint256 indexed challengeId, address indexed winner, uint256 prize);
   event ModeratorAdded(address indexed moderator);
   event ModeratorRemoved(address indexed moderator);
   event ModeratorFlagged(address indexed flagger, address indexed flaggedModerator, string reason);
   event VoterRewardDistributed(address indexed voter, uint256 amount, uint256 monthKey);
   event VoterRewardWithdrawn(address indexed voter, uint256 amount, uint256 monthKey);
   event ModeratorRewardWithdrawn(address indexed moderator, uint256 amount, uint256 monthKey);
   event VotesPerMonthUpdated(uint256 oldLimit, uint256 newLimit);
   event Withdrawal(address indexed recipient, uint256 amount);
   
   modifier onlyModerator() {
       require(moderators[msg.sender], "Only moderator");
       _;
   }
   
   modifier onlyOwner() {
       require(msg.sender == owner, "Only owner");
       _;
   }
   
   modifier nonReentrant() {
       require(_status != _ENTERED, "ReentrancyGuard: reentrant call");
       _status = _ENTERED;
       _;
       _status = _NOT_ENTERED;
   }
   
   function _safeTransfer(address payable recipient, uint256 amount) internal {
       require(address(this).balance >= amount, "Insufficient contract balance");
       (bool success, ) = recipient.call{value: amount}("");
       require(success, "ETH transfer failed");
   }
   
   function withdraw() external nonReentrant {
       uint256 amount = pendingWithdrawals[msg.sender];
       require(amount > 0, "No funds to withdraw");
       
       pendingWithdrawals[msg.sender] = 0;
       
       emit Withdrawal(msg.sender, amount);
       
       (bool success, ) = msg.sender.call{value: amount}("");
       require(success, "Withdraw failed");
   }
   
   function setVotesPerMonth(uint256 _newLimit) external onlyOwner {
       require(_newLimit > 0, "Vote limit must be greater than 0");
       uint256 oldLimit = votesPerMonth;
       votesPerMonth = _newLimit;
       emit VotesPerMonthUpdated(oldLimit, _newLimit);
   }
   
   function addModerator(address _moderator) external onlyOwner {
       require(_moderator != address(0), "Invalid address");
       require(!moderators[_moderator], "Already a moderator");
       
      moderators[_moderator] = true;
      unchecked {
          moderatorCount++;
      }
      emit ModeratorAdded(_moderator);
   }
   
   function removeModerator(address _moderator) external onlyOwner {
       require(moderators[_moderator], "Not a moderator");
       moderators[_moderator] = false;
       moderatorCount--;
       emit ModeratorRemoved(_moderator);
   }
   
   function flagModerator(address _moderator, string memory _reason) external onlyModerator {
       require(moderators[_moderator], "Target is not a moderator");
       require(_moderator != msg.sender, "Cannot flag yourself");
       require(!hasModeratorFlagged[msg.sender][_moderator], "Already flagged this moderator");
       
      hasModeratorFlagged[msg.sender][_moderator] = true;
      unchecked {
          moderatorFlags[_moderator]++;
      }
      
      emit ModeratorFlagged(msg.sender, _moderator, _reason);
   }
   
   function getModeratorReviewedVoters(address _moderator) external view returns (address[] memory) {
       return moderatorReviewedVoters[_moderator];
   }
   
   function getModeratorReviewCount(address _moderator, uint256 _monthKey) external view returns (uint256) {
       return moderatorReviews[_moderator][_monthKey];
   }
   
   function getModeratorFlagCount(address _moderator) external view returns (uint256) {
       return moderatorFlags[_moderator];
   }
   
   function didModeratorReview(address _moderator, address _voter) external view returns (bool) {
       return hasModeratorReviewed[_moderator][_voter];
   }
   
   function getCurrentMonthKey() public view returns (uint256) {
       uint256 currentTime = block.timestamp;
       return currentTime / MONTH_IN_SECONDS;
   }
   
   function verifyVoter(address _voter) external onlyModerator {
      verifiedVoters[_voter] = true;
      
      uint256 currentMonth = getCurrentMonthKey();
      unchecked {
          moderatorReviews[msg.sender][currentMonth]++;
          totalReviewsByMonth[currentMonth]++;
      }
       
       if (!hasModeratorReviewed[msg.sender][_voter]) {
           moderatorReviewedVoters[msg.sender].push(_voter);
           hasModeratorReviewed[msg.sender][_voter] = true;
       }
   }
   
   function removeVoterVerification(address _voter) external onlyModerator {
       verifiedVoters[_voter] = false;
   }
   
   function createPortfolio(string memory _portfolioUrl) external {
       require(bytes(_portfolioUrl).length > 0, "Invalid URL");
       
       portfolios[msg.sender] = Portfolio({
           owner: msg.sender,
           portfolioUrl: _portfolioUrl,
           timestamp: block.timestamp,
           isActive: true,
           isApproved: false
       });
       
       emit PortfolioCreated(msg.sender, _portfolioUrl);
   }
   
   function approvePortfolio(address _user) external onlyModerator {
       require(portfolios[_user].isActive, "Portfolio not active");
       portfolios[_user].isApproved = true;
       emit PortfolioApproved(_user);
   }
   
   uint256 public challengeCounter = 0;
   
   function createChallenge(
       address _opponent,
       uint256 _duration
   ) external payable returns (uint256) {
       require(portfolios[msg.sender].isApproved, "Your portfolio not approved");
       require(portfolios[_opponent].isApproved, "Opponent portfolio not approved");
       require(_opponent != address(0) && _opponent != msg.sender, "Invalid opponent");
      require(msg.value > 0, "Entry fee required");
      require(_duration > 0, "Invalid duration");
      
      unchecked {
          challengeCounter++;
      }
      
      challenges[challengeCounter] = Challenge({
           challengeId: challengeCounter,
           challenger: msg.sender,
           opponent: _opponent,
           entryFee: msg.value,
           duration: _duration,
           startTime: 0,
           endTime: 0,
           status: Status.pending,
           accepted: false,
           challengerPortfolio: portfolios[msg.sender],
           opponentPortfolio: portfolios[_opponent],
           challengerVotes: 0,
           opponentVotes: 0,
           lastVoter: address(0),
           lastVoteForChallenger: false
       });
       
       userChallenges[msg.sender].push(challengeCounter);
       userChallenges[_opponent].push(challengeCounter);
       
       emit ChallengeCreated(challengeCounter, msg.sender, _opponent);
       return challengeCounter;
   }
   
   function acceptChallenge(uint256 _challengeId) external payable {
       Challenge storage challenge = challenges[_challengeId];
       require(challenge.opponent == msg.sender, "Only opponent can accept");
       require(challenge.status == Status.pending, "Challenge not pending");
       require(!challenge.accepted, "Challenge already accepted");
       require(msg.value == challenge.entryFee, "Entry fee mismatch");
       
       challenge.accepted = true;
       challenge.status = Status.Active;
       challenge.startTime = block.timestamp;
       challenge.endTime = block.timestamp + challenge.duration;
       
       emit ChallengeAccepted(_challengeId, msg.sender);
   }
   
   function cancelChallenge(uint256 _challengeId) external nonReentrant {
       Challenge storage challenge = challenges[_challengeId];
       require(challenge.challenger == msg.sender, "Only challenger can cancel");
       require(challenge.status == Status.pending, "Challenge not pending");
       require(!challenge.accepted, "Challenge already accepted");
       
       uint256 refundAmount = challenge.entryFee;
       
       challenge.status = Status.Cancelled;
       
       emit ChallengeCancelled(_challengeId, msg.sender);
       
       pendingWithdrawals[msg.sender] += refundAmount;
   }

   
   function vote(uint256 _challengeId, bool _voteForChallenger) external {
       require(verifiedVoters[msg.sender], "Not a verified voter");
       require(!hasVoted[_challengeId][msg.sender], "Already voted");
       
       Challenge storage challenge = challenges[_challengeId];
       require(challenge.status == Status.Active, "Challenge not active");
       require(block.timestamp < challenge.endTime, "Voting ended");
       
       uint256 currentMonth = getCurrentMonthKey();
       require(
           votesUsedThisMonth[msg.sender][currentMonth] < votesPerMonth,
           "Monthly vote limit reached"
       );
       
      hasVoted[_challengeId][msg.sender] = true;
      voterVotedForChallenger[_challengeId][msg.sender] = _voteForChallenger;
      unchecked {
          votesUsedThisMonth[msg.sender][currentMonth]++;
      }
      
      voterChallenges[msg.sender].push(_challengeId);
       
      challenge.lastVoter = msg.sender;
      challenge.lastVoteForChallenger = _voteForChallenger;
      
      if (_voteForChallenger) {
          unchecked {
              challengerVoteCounts[_challengeId]++;
          }
      } else {
          unchecked {
              opponentVoteCounts[_challengeId]++;
          }
      }
       
       emit VoteCast(_challengeId, _voteForChallenger);
   }
   
   function getRemainingVotes(address _voter) external view returns (uint256) {
       if (!verifiedVoters[_voter]) {
           return 0;
       }
       uint256 currentMonth = getCurrentMonthKey();
       uint256 votesUsed = votesUsedThisMonth[_voter][currentMonth];
       if (votesUsed >= votesPerMonth) {
           return 0;
       }
       return votesPerMonth - votesUsed;
   }
   
   function determineWinner(uint256 _challengeId) external nonReentrant {
       Challenge storage challenge = challenges[_challengeId];
       require(challenge.status == Status.Active, "Challenge not active");
       require(block.timestamp >= challenge.endTime, "Voting still open");
       
       uint256 challengerVotes = challengerVoteCounts[_challengeId];
       uint256 opponentVotes = opponentVoteCounts[_challengeId];
       
       address winner;
       uint256 totalPool = challenge.entryFee * 2;
       bool isTie = false;
       
       if (challengerVotes > opponentVotes) {
           winner = challenge.challenger;
       } else if (opponentVotes > challengerVotes) {
           winner = challenge.opponent;
       } else {
           require(challenge.lastVoter != address(0), "No votes cast");
           isTie = true;
           
           if (challenge.lastVoteForChallenger) {
               challengerVoteCounts[_challengeId]--;
               challengerVotes--;
               winner = challenge.opponent;
           } else {
               opponentVoteCounts[_challengeId]--;
               opponentVotes--;
               winner = challenge.challenger;
           }
       }
       
       uint256 winnerPrize = (totalPool * 80) / 100;
       uint256 voterRewardPool = (totalPool * 5) / 100;
       uint256 platformFee = (totalPool * 10) / 100;
       uint256 moderatorPool = (totalPool * 5) / 100;
       
       uint256 currentMonth = getCurrentMonthKey();
       totalPlatformEarnings += platformFee;
       platformEarningsByMonth[currentMonth] += moderatorPool;
       
       bool winnerIsChallenger = (winner == challenge.challenger);
       
       if (isTie) {
           address lastVoterAddress = challenge.lastVoter;
           require(lastVoterAddress != address(0), "No last voter recorded");
           
           voterClaimedReward[_challengeId][lastVoterAddress] = true;
       }
       
       uint256 winnerSideVoteCount = winnerIsChallenger ? challengerVotes : opponentVotes;
       
       if (winnerSideVoteCount == 0) {
           voterRewardPool = 0;
       }
       
       challengeVoterRewardPool[_challengeId] = voterRewardPool;
       challengeWinnerSideVoteCount[_challengeId] = winnerSideVoteCount;
       challengeWinnerIsChallenger[_challengeId] = winnerIsChallenger;
       
       challenge.status = Status.Completed;
       challenge.challengerVotes = challengerVotes;
       challenge.opponentVotes = opponentVotes;
       
       emit ChallengeCompleted(_challengeId, winner, winnerPrize);
       
       pendingWithdrawals[winner] += winnerPrize;
       pendingWithdrawals[platformWallet] += platformFee;
   }
   
   function claimVoterReward(uint256 _challengeId) external nonReentrant {
       require(hasVoted[_challengeId][msg.sender], "Did not vote in this challenge");
       require(!voterClaimedReward[_challengeId][msg.sender], "Reward already claimed");
       
       Challenge storage challenge = challenges[_challengeId];
       require(challenge.status == Status.Completed, "Challenge not completed");
       
       bool winnerIsChallenger = challengeWinnerIsChallenger[_challengeId];
       bool voterVotedForChallengerSide = voterVotedForChallenger[_challengeId][msg.sender];
       bool votedForWinner = (winnerIsChallenger && voterVotedForChallengerSide) || 
                            (!winnerIsChallenger && !voterVotedForChallengerSide);
       
       require(votedForWinner, "Did not vote for winner");
       
       uint256 voterRewardPool = challengeVoterRewardPool[_challengeId];
       uint256 winnerSideVoteCount = challengeWinnerSideVoteCount[_challengeId];
       require(voterRewardPool > 0 && winnerSideVoteCount > 0, "No rewards available");
       
       uint256 reward = voterRewardPool / winnerSideVoteCount;
       require(reward > 0, "Reward amount is zero");
       
       uint256 challengeMonth = challenge.endTime / MONTH_IN_SECONDS;
       
       voterClaimedReward[_challengeId][msg.sender] = true;
       voterRewards[msg.sender][challengeMonth] += reward;
       
       emit VoterRewardDistributed(msg.sender, reward, challengeMonth);
       
       pendingWithdrawals[msg.sender] += reward;
   }
   
   function withdrawVoterRewards(uint256 _monthKey) external nonReentrant {
       require(voterRewards[msg.sender][_monthKey] > 0, "No rewards to withdraw");
       require(_monthKey < getCurrentMonthKey(), "Can only withdraw for past months");
       
       uint256 amount = voterRewards[msg.sender][_monthKey];
       
       voterRewards[msg.sender][_monthKey] = 0;
       
       emit VoterRewardWithdrawn(msg.sender, amount, _monthKey);
       
       pendingWithdrawals[msg.sender] += amount;
   }
   
   function withdrawModeratorRewards(uint256 _monthKey) external nonReentrant {
       require(moderators[msg.sender], "Not a moderator");
       require(_monthKey < getCurrentMonthKey(), "Can only withdraw for past months");
       
       uint256 moderatorReviewCount = moderatorReviews[msg.sender][_monthKey];
       require(moderatorReviewCount > 0, "No reviews in this month");
       
       uint256 totalReviews = totalReviewsByMonth[_monthKey];
       require(totalReviews > 0, "No reviews recorded for this month");
       
       uint256 monthEarnings = platformEarningsByMonth[_monthKey];
       require(monthEarnings > 0, "No platform earnings for this month");
       
       uint256 moderatorPoolForMonth = platformEarningsByMonth[_monthKey];
       
       uint256 reward = (moderatorPoolForMonth * moderatorReviewCount) / totalReviews;
       
       require(reward > 0, "Reward amount is zero");
       
       moderatorReviews[msg.sender][_monthKey] = 0;
       
       platformEarningsByMonth[_monthKey] -= reward;
       totalReviewsByMonth[_monthKey] -= moderatorReviewCount;
       
       emit ModeratorRewardWithdrawn(msg.sender, reward, _monthKey);
       
       pendingWithdrawals[msg.sender] += reward;
   }
   
   function claimUnclaimedModeratorRewards(uint256 _monthKey) external onlyOwner nonReentrant {
       require(_monthKey < getCurrentMonthKey(), "Can only claim for past months");
       
       uint256 totalReviews = totalReviewsByMonth[_monthKey];
       uint256 moderatorPoolForMonth = platformEarningsByMonth[_monthKey];
       
       if (totalReviews == 0 && moderatorPoolForMonth > 0) {
           platformEarningsByMonth[_monthKey] = 0;
           
           emit ModeratorRewardWithdrawn(address(0), moderatorPoolForMonth, _monthKey);
           
           pendingWithdrawals[platformWallet] += moderatorPoolForMonth;
       } else {
           revert("Moderator rewards already distributed or no pool available");
       }
   }
   
   function getVoterRewards(address _voter, uint256 _monthKey) external view returns (uint256) {
       return voterRewards[_voter][_monthKey];
   }
   
   function getModeratorReviews(address _moderator, uint256 _monthKey) external view returns (uint256) {
       return moderatorReviews[_moderator][_monthKey];
   }

   
} 