# Solidity Syntax Reference for Portfolio Battle Game

## 1. STRUCT SYNTAX

```solidity
// Basic struct definition
struct Portfolio {
    address owner;
    uint256 totalValue;
    uint256 timestamp;
    bool isActive;
}

// Struct with nested structs
struct Challenge {
    uint256 challengeId;
    address challenger;
    address opponent;
    uint256 entryFee;
    uint256 startTime;
    uint256 endTime;
    Status status;  // Using enum
    Portfolio challengerPortfolio;
    Portfolio opponentPortfolio;
}

// Enum for status
enum Status {
    Pending,
    Active,
    Completed,
    Cancelled
}
```

## 2. STORAGE PATTERNS

```solidity
// Mappings
mapping(address => Portfolio) public portfolios;
mapping(uint256 => Challenge) public challenges;
mapping(address => uint256[]) public userChallenges;  
// Array of challenge IDs

// Arrays
Portfolio[] public allPortfolios;
uint256[] public activeChallengeIds;

// Counters
uint256 public challengeCounter;
uint256 public totalChallenges;
```

## 3. FUNCTION SYNTAX

### Basic Function Types

```solidity
// Public function (can be called internally and externally)
function createPortfolio(uint256 _value) public {
    // code here
}

// External function (only called externally)
function joinChallenge(uint256 _challengeId) external {
    // code here
}

// Internal function (only called within contract)
function _calculateWinner(uint256 _challengeId) internal returns (address) {
    // code here
}

// Private function (only called within same contract)
function _updatePortfolio(address _user, uint256 _value) private {
    // code here
}

// View function (reads state, doesn't modify)
function getPortfolio(address _user) public view returns (Portfolio memory) {
    return portfolios[_user];
}

// Pure function (doesn't read or modify state)
function calculatePercentage(uint256 _part, uint256 _total) public pure returns (uint256) {
    return (_part * 100) / _total;
}

// Payable function (can receive ETH)
function createChallenge(address _opponent) external payable {
    require(msg.value >= entryFee, "Insufficient fee");
    // code here
}
```

### Function with Returns

```solidity
// Single return
function getOwner() public view returns (address) {
    return owner;
}

// Multiple returns
function getChallengeInfo(uint256 _challengeId) 
    public 
    view 
    returns (
        address challenger,
        address opponent,
        uint256 entryFee,
        Status status
    ) 
{
    Challenge storage challenge = challenges[_challengeId];
    return (
        challenge.challenger,
        challenge.opponent,
        challenge.entryFee,
        challenge.status
    );
}

// Named returns
function getPortfolioValue(address _user) 
    public 
    view 
    returns (uint256 value) 
{
    value = portfolios[_user].totalValue;
}
```

## 4. WORKING WITH STRUCTS

```solidity
// Creating a struct instance
function createPortfolio(uint256 _value) public {
    Portfolio memory newPortfolio = Portfolio({
        owner: msg.sender,
        totalValue: _value,
        timestamp: block.timestamp,
        isActive: true
    });
    
    // Store in mapping
    portfolios[msg.sender] = newPortfolio;
    
    // Or push to array
    allPortfolios.push(newPortfolio);
}

// Updating a struct (use storage keyword)
function updatePortfolioValue(uint256 _newValue) public {
    Portfolio storage myPortfolio = portfolios[msg.sender];
    myPortfolio.totalValue = _newValue;
    myPortfolio.timestamp = block.timestamp;
}

// Reading a struct
function getMyPortfolio() public view returns (Portfolio memory) {
    return portfolios[msg.sender];
}

// Accessing struct fields
function getPortfolioOwner(address _user) public view returns (address) {
    return portfolios[_user].owner;
}
```

## 5. MODIFIERS

```solidity
// Define modifier
modifier onlyOwner() {
    require(msg.sender == owner, "Not owner");
    _;  // This is where the function body executes
}

modifier validChallenge(uint256 _challengeId) {
    require(_challengeId > 0 && _challengeId <= challengeCounter, "Invalid challenge");
    require(challenges[_challengeId].status == Status.Pending, "Challenge not available");
    _;
}

modifier onlyParticipant(uint256 _challengeId) {
    Challenge storage challenge = challenges[_challengeId];
    require(
        msg.sender == challenge.challenger || msg.sender == challenge.opponent,
        "Not a participant"
    );
    _;
}

// Using modifiers
function cancelChallenge(uint256 _challengeId) 
    external 
    onlyParticipant(_challengeId) 
{
    // code here
}
```

## 6. EVENTS

```solidity
// Define events
event PortfolioCreated(address indexed user, uint256 value, uint256 timestamp);
event ChallengeCreated(uint256 indexed challengeId, address challenger, address opponent);
event ChallengeJoined(uint256 indexed challengeId, address participant);
event ChallengeCompleted(uint256 indexed challengeId, address winner, uint256 prize);

// Emit events
function createPortfolio(uint256 _value) public {
    portfolios[msg.sender] = Portfolio({
        owner: msg.sender,
        totalValue: _value,
        timestamp: block.timestamp,
        isActive: true
    });
    
    emit PortfolioCreated(msg.sender, _value, block.timestamp);
}
```

## 7. REQUIRE AND REVERT

```solidity
// Require statement
function joinChallenge(uint256 _challengeId) external payable {
    require(msg.value >= entryFee, "Insufficient entry fee");
    require(portfolios[msg.sender].isActive, "Portfolio not active");
    require(
        block.timestamp < challenges[_challengeId].endTime,
        "Challenge expired"
    );
    // code here
}

// Custom error (more gas efficient)
error InsufficientFunds(uint256 required, uint256 provided);
error ChallengeNotFound(uint256 challengeId);

function joinChallenge(uint256 _challengeId) external payable {
    if (msg.value < entryFee) {
        revert InsufficientFunds(entryFee, msg.value);
    }
    if (challenges[_challengeId].challenger == address(0)) {
        revert ChallengeNotFound(_challengeId);
    }
    // code here
}
```

## 8. GAME LOGIC FUNCTIONS - EXAMPLES

```solidity
// Create a challenge
function createChallenge(address _opponent, uint256 _duration) 
    external 
    payable 
    returns (uint256) 
{
    require(msg.value >= entryFee, "Insufficient fee");
    require(_opponent != address(0) && _opponent != msg.sender, "Invalid opponent");
    require(portfolios[msg.sender].isActive, "Your portfolio not active");
    require(portfolios[_opponent].isActive, "Opponent portfolio not active");
    
    challengeCounter++;
    
    challenges[challengeCounter] = Challenge({
        challengeId: challengeCounter,
        challenger: msg.sender,
        opponent: _opponent,
        entryFee: msg.value,
        startTime: block.timestamp,
        endTime: block.timestamp + _duration,
        status: Status.Pending,
        challengerPortfolio: portfolios[msg.sender],
        opponentPortfolio: portfolios[_opponent]
    });
    
    emit ChallengeCreated(challengeCounter, msg.sender, _opponent);
    return challengeCounter;
}

// Join a challenge
function joinChallenge(uint256 _challengeId) external payable {
    Challenge storage challenge = challenges[_challengeId];
    require(challenge.status == Status.Pending, "Challenge not available");
    require(msg.sender == challenge.opponent, "Not the opponent");
    require(msg.value >= challenge.entryFee, "Insufficient fee");
    
    challenge.status = Status.Active;
    challenge.opponentPortfolio = portfolios[msg.sender];
    
    emit ChallengeJoined(_challengeId, msg.sender);
}

// Determine winner
function determineWinner(uint256 _challengeId) external {
    Challenge storage challenge = challenges[_challengeId];
    require(challenge.status == Status.Active, "Challenge not active");
    require(block.timestamp >= challenge.endTime, "Challenge not ended");
    
    address winner;
    if (challenge.challengerPortfolio.totalValue > challenge.opponentPortfolio.totalValue) {
        winner = challenge.challenger;
    } else if (challenge.opponentPortfolio.totalValue > challenge.challengerPortfolio.totalValue) {
        winner = challenge.opponent;
    } else {
        // Tie - split prize
        uint256 prize = challenge.entryFee * 2;
        payable(challenge.challenger).transfer(prize / 2);
        payable(challenge.opponent).transfer(prize / 2);
        challenge.status = Status.Completed;
        emit ChallengeCompleted(_challengeId, address(0), prize);
        return;
    }
    
    uint256 prize = challenge.entryFee * 2;
    uint256 platformFee = (prize * 5) / 100;  // 5% platform fee
    uint256 winnerPrize = prize - platformFee;
    
    payable(winner).transfer(winnerPrize);
    payable(platformWallet).transfer(platformFee);
    
    challenge.status = Status.Completed;
    emit ChallengeCompleted(_challengeId, winner, winnerPrize);
}

// Get user's challenges
function getUserChallenges(address _user) 
    external 
    view 
    returns (uint256[] memory) 
{
    return userChallenges[_user];
}
```

## 9. ARRAY OPERATIONS

```solidity
// Push to array
function addChallenge(uint256 _challengeId) internal {
    activeChallengeIds.push(_challengeId);
    userChallenges[msg.sender].push(_challengeId);
}

// Get array length
function getActiveChallengesCount() public view returns (uint256) {
    return activeChallengeIds.length;
}

// Loop through array
function getAllActiveChallenges() public view returns (Challenge[] memory) {
    Challenge[] memory result = new Challenge[](activeChallengeIds.length);
    for (uint256 i = 0; i < activeChallengeIds.length; i++) {
        result[i] = challenges[activeChallengeIds[i]];
    }
    return result;
}
```

## 10. PAYMENT HANDLING

```solidity
// Send ETH
function withdrawPrize(uint256 _challengeId) external {
    // Use transfer (reverts on failure)
    payable(msg.sender).transfer(amount);
    
    // Or use send (returns bool)
    bool sent = payable(msg.sender).send(amount);
    require(sent, "Transfer failed");
    
    // Or use call (recommended)
    (bool success, ) = payable(msg.sender).call{value: amount}("");
    require(success, "Transfer failed");
}

// Receive ETH
receive() external payable {
    // Handle direct ETH transfers
}

fallback() external payable {
    // Handle unknown function calls
}
```

## 11. TIME-BASED OPERATIONS

```solidity
// Using block.timestamp
uint256 public challengeDuration = 7 days;  // or 604800 seconds
uint256 public challengeEndTime = block.timestamp + challengeDuration;

// Check if time passed
if (block.timestamp >= challengeEndTime) {
    // Challenge ended
}

// Time units: seconds, minutes, hours, days, weeks
uint256 oneWeek = 1 weeks;
uint256 oneDay = 1 days;
uint256 oneHour = 1 hours;
```

## 12. COMPLETE FUNCTION TEMPLATE

```solidity
function functionName(
    uint256 _param1,
    address _param2
) 
    external  // or public, internal, private
    payable   // if receiving ETH
    onlyOwner // modifiers here
    returns (uint256, address)  // return types
{
    // 1. Validations
    require(_param1 > 0, "Invalid param1");
    require(_param2 != address(0), "Invalid address");
    
    // 2. State changes
    someVariable = _param1;
    
    // 3. Logic
    uint256 result = _param1 * 2;
    
    // 4. Events
    emit SomeEvent(_param1, _param2);
    
    // 5. Returns
    return (result, _param2);
}
```

## KEY POINTS TO REMEMBER:

1. **storage** vs **memory**: Use `storage` when modifying existing structs, use `memory` for new instances or when reading
2. **msg.sender**: Address of the function caller
3. **msg.value**: Amount of ETH sent with the transaction
4. **block.timestamp**: Current block timestamp
5. **require()**: Reverts transaction if condition is false
6. **Events**: Use for logging and off-chain tracking
7. **Modifiers**: Reusable code that runs before/after functions
8. **Mappings**: Key-value storage (like dictionaries)
9. **Arrays**: Dynamic or fixed-size lists

Good luck building your Portfolio Battle game! 🚀





