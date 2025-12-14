import { useState, useEffect, useCallback } from "react";
import { useAuth0 } from "@auth0/auth0-react";
import { ethers } from "ethers";
import { useRoles } from "../hooks/useRoles";

interface ProfileProps {
  contract: ethers.Contract | null;
  account: string;
}

interface Portfolio {
  owner: string;
  portfolioUrl: string;
  timestamp: bigint;
  isActive: boolean;
  isApproved: boolean;
}

interface SearchedUser {
  address: string;
  portfolio: Portfolio;
  isVerified: boolean;
}

export function Profile({ contract, account }: ProfileProps) {
  const { user } = useAuth0();
  const { isModerator, isVerifiedVoter } = useRoles();
  const [userPortfolio, setUserPortfolio] = useState<Portfolio | null>(null);
  const [pendingWithdrawal, setPendingWithdrawal] = useState("0");
  const [remainingVotes, setRemainingVotes] = useState(0);
  const [voterRewards, setVoterRewards] = useState<{ currentMonth: string }>({ currentMonth: "0" });
  const [loading, setLoading] = useState(false);
  const [searchAddress, setSearchAddress] = useState("");
  const [searchedUser, setSearchedUser] = useState<SearchedUser | null>(null);

  const loadUserData = useCallback(async () => {
    if (!contract || !account) return;

    try {
      setLoading(true);

      // Load user's portfolio
      const portfolio = await contract.portfolios(account);
      setUserPortfolio({
        owner: portfolio[0],
        portfolioUrl: portfolio[1],
        timestamp: portfolio[2],
        isActive: portfolio[3],
        isApproved: portfolio[4],
      });

      // Load pending withdrawal
      const pending = await contract.pendingWithdrawals(account);
      setPendingWithdrawal(ethers.formatEther(pending));

      // Load remaining votes
      const remaining = await contract.getRemainingVotes(account);
      setRemainingVotes(Number(remaining));

      // Load voter rewards for current month
      const currentMonth = Math.floor(Date.now() / (30 * 24 * 60 * 60 * 1000));
      const rewards = await contract.getVoterRewards(account, currentMonth);
      setVoterRewards({
        currentMonth: ethers.formatEther(rewards),
      });

    } catch (error) {
      console.error("Error loading user data:", error);
    } finally {
      setLoading(false);
    }
  }, [contract, account]);

  useEffect(() => {
    loadUserData();
  }, [loadUserData]);

  const searchUser = async () => {
    if (!contract || !searchAddress) return;

    try {
      setLoading(true);
      const portfolio = await contract.portfolios(searchAddress);
      const isVerified = await contract.verifiedVoters(searchAddress);

      setSearchedUser({
        address: searchAddress,
        portfolio: {
          owner: portfolio[0],
          portfolioUrl: portfolio[1],
          timestamp: portfolio[2],
          isActive: portfolio[3],
          isApproved: portfolio[4],
        },
        isVerified,
      });
    } catch (error) {
      console.error("Error searching user:", error);
      alert("Error searching user");
    } finally {
      setLoading(false);
    }
  };

  const verifyUser = async (userAddress: string) => {
    if (!contract || !isModerator) return;

    try {
      setLoading(true);
      const tx = await contract.verifyVoter(userAddress);
      await tx.wait();
      alert("User verified successfully!");
      if (searchedUser && searchedUser.address === userAddress) {
        setSearchedUser({ ...searchedUser, isVerified: true });
      }
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Unknown error';
      alert(`Error: ${message}`);
    } finally {
      setLoading(false);
    }
  };

  const removeVerification = async (userAddress: string) => {
    if (!contract || !isModerator) return;

    try {
      setLoading(true);
      const tx = await contract.removeVoterVerification(userAddress);
      await tx.wait();
      alert("User verification removed!");
      if (searchedUser && searchedUser.address === userAddress) {
        setSearchedUser({ ...searchedUser, isVerified: false });
      }
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Unknown error';
      alert(`Error: ${message}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      {/* Profile Header Card */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden">
        <div className="h-32 bg-gradient-to-r from-blue-500 to-purple-600"></div>
        <div className="px-8 pb-8">
          <div className="relative flex justify-between items-end -mt-12 mb-6">
            <div className="flex items-end gap-6">
              <img
                src={user?.picture || '/default-avatar.png'}
                alt="Profile"
                className="w-24 h-24 rounded-2xl border-4 border-white shadow-lg bg-white"
              />
              <div className="mb-1">
                <h2 className="text-2xl font-bold text-gray-900">{user?.name || user?.nickname}</h2>
                <div className="flex items-center gap-2 text-gray-500 text-sm mt-1">
                  <span className="font-mono bg-gray-100 px-2 py-0.5 rounded border border-gray-200">
                    {account}
                  </span>
                </div>
              </div>
            </div>
            <div className={`px-4 py-1.5 rounded-full text-sm font-medium border ${
              isVerifiedVoter 
                ? 'bg-green-50 text-green-700 border-green-200' 
                : 'bg-red-50 text-red-700 border-red-200'
            }`}>
              {isVerifiedVoter ? 'Verified Voter' : 'Unverified'}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="bg-gray-50 p-4 rounded-xl border border-gray-100">
              <span className="block text-xs font-medium text-gray-500 uppercase tracking-wider mb-1">Role</span>
              <span className="font-semibold text-gray-900 flex items-center gap-2">
                {isModerator ? '🛡️ Moderator' : '👤 User'}
              </span>
            </div>

            <div className="bg-gray-50 p-4 rounded-xl border border-gray-100">
              <span className="block text-xs font-medium text-gray-500 uppercase tracking-wider mb-1">Votes Left</span>
              <span className="font-semibold text-gray-900">{remainingVotes}</span>
            </div>

            <div className="bg-gray-50 p-4 rounded-xl border border-gray-100">
              <span className="block text-xs font-medium text-gray-500 uppercase tracking-wider mb-1">Pending ETH</span>
              <span className="font-semibold text-gray-900">{pendingWithdrawal}</span>
            </div>

            <div className="bg-gray-50 p-4 rounded-xl border border-gray-100">
              <span className="block text-xs font-medium text-gray-500 uppercase tracking-wider mb-1">Month Rewards</span>
              <span className="font-semibold text-gray-900">{voterRewards.currentMonth} ETH</span>
            </div>
          </div>
        </div>
      </div>

      {/* Portfolio Status Card */}
      {userPortfolio && (
        <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-8">
          <h3 className="text-lg font-bold text-gray-900 mb-6 flex items-center gap-2">
            <span className="text-2xl">💼</span> Portfolio Status
          </h3>
          <div className="flex flex-col md:flex-row gap-6 items-start md:items-center justify-between bg-blue-50 rounded-xl p-6 border border-blue-100">
            <div className="space-y-1">
              <p className="text-sm text-blue-600 font-medium">Portfolio URL</p>
              <a 
                href={userPortfolio.portfolioUrl} 
                target="_blank" 
                rel="noopener noreferrer" 
                className="text-blue-700 font-semibold hover:underline break-all text-lg"
              >
                {userPortfolio.portfolioUrl}
              </a>
            </div>
            <div className="flex gap-8">
              <div>
                <p className="text-sm text-blue-600 font-medium">Status</p>
                <p className="font-semibold text-blue-900">
                  {userPortfolio.isApproved ? '✅ Approved' : '⏳ Pending'}
                </p>
              </div>
              <div>
                <p className="text-sm text-blue-600 font-medium">Created</p>
                <p className="font-semibold text-blue-900">
                  {new Date(Number(userPortfolio.timestamp) * 1000).toLocaleDateString()}
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {isModerator && (
        <div className="bg-white rounded-2xl shadow-sm border border-purple-100 p-8 relative overflow-hidden">
          <div className="absolute top-0 right-0 w-32 h-32 bg-purple-50 rounded-bl-full -mr-16 -mt-16 z-0"></div>
          <div className="relative z-10">
            <h2 className="text-2xl font-bold text-gray-900 mb-6 flex items-center gap-2">
              🛡️ Moderator Panel
            </h2>

            <div className="mb-8">
              <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wider mb-4">Search & Verify Users</h3>
              <div className="flex gap-3">
                <input
                  type="text"
                  placeholder="Enter wallet address (0x...)"
                  value={searchAddress}
                  onChange={(e) => setSearchAddress(e.target.value)}
                  className="flex-1 px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-purple-500 focus:border-transparent outline-none transition-all shadow-sm"
                />
                <button 
                  onClick={searchUser} 
                  disabled={loading} 
                  className="bg-purple-600 hover:bg-purple-700 text-white px-8 py-3 rounded-xl font-medium transition-all shadow-md hover:shadow-lg disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {loading ? 'Searching...' : 'Search'}
                </button>
              </div>
            </div>

            {searchedUser && (
              <div className="bg-gray-50 border border-gray-200 rounded-xl p-6 animate-fade-in">
                <div className="flex justify-between items-start mb-6">
                  <div>
                    <h4 className="text-lg font-bold text-gray-900">User Details</h4>
                    <p className="font-mono text-sm text-gray-500 mt-1">{searchedUser.address}</p>
                  </div>
                  <span className={`px-3 py-1 rounded-full text-sm font-medium ${
                    searchedUser.isVerified ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'
                  }`}>
                    {searchedUser.isVerified ? 'Verified' : 'Not Verified'}
                  </span>
                </div>

                {searchedUser.portfolio.portfolioUrl && (
                  <div className="mb-6 p-4 bg-white rounded-lg border border-gray-200">
                    <p className="text-sm text-gray-500 mb-1">Portfolio URL</p>
                    <a href={searchedUser.portfolio.portfolioUrl} target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline font-medium">
                      {searchedUser.portfolio.portfolioUrl}
                    </a>
                  </div>
                )}

                <div className="flex gap-4">
                  {!searchedUser.isVerified ? (
                    <button
                      onClick={() => verifyUser(searchedUser.address)}
                      disabled={loading}
                      className="flex-1 bg-green-600 hover:bg-green-700 text-white px-4 py-3 rounded-xl font-medium transition-all shadow-sm hover:shadow-md disabled:opacity-50"
                    >
                      Verify User
                    </button>
                  ) : (
                    <button
                      onClick={() => removeVerification(searchedUser.address)}
                      disabled={loading}
                      className="flex-1 bg-red-600 hover:bg-red-700 text-white px-4 py-3 rounded-xl font-medium transition-all shadow-sm hover:shadow-md disabled:opacity-50"
                    >
                      Remove Verification
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}