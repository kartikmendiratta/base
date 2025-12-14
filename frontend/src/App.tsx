import { useState, useEffect } from "react";
import { useDisconnect } from "wagmi";
import { useAuth0 } from "@auth0/auth0-react";
import { ethers } from "ethers";
import { Routes, Route } from "react-router-dom";
import { getContract, connectWallet } from "./utils/contract";
import { PortfolioSection } from "./components/PortfolioSection";
import { ChallengeSection } from "./components/ChallengeSection";
import { VotingSection } from "./components/VotingSection";
import { ModeratorSection } from "./components/ModeratorSection";
import { OwnerSection } from "./components/OwnerSection";
import { RewardsSection } from "./components/RewardsSection";
import { Leaderboard } from "./components/Leaderboard";
import { NavBar } from "./components/NavBar";
import { Profile } from "./components/Profile";
import { useRoles } from "./hooks/useRoles";
import "./App.css";

function App() {
  const { isAuthenticated, loginWithRedirect, logout, user, isLoading: authLoading } = useAuth0();
  const { isOwner, isModerator, isVerifiedVoter } = useRoles();
  const [account, setAccount] = useState<string>("");
  const [contract, setContract] = useState<ethers.Contract | null>(null);
  const [walletLoading, setWalletLoading] = useState(false);
  const { disconnect } = useDisconnect();

  useEffect(() => {
    if (isAuthenticated) {
      checkWalletConnection();
    }
  }, [isAuthenticated]);

  const checkWalletConnection = async () => {
    if (window.ethereum) {
      try {
        const accounts = await window.ethereum.request({
          method: "eth_accounts",
        });
        if (accounts.length > 0) {
          setAccount(accounts[0]);
          const { contract } = await getContract();
          setContract(contract);
        }
      } catch (error) {
        console.error("Error checking wallet:", error);
      }
    }
  };

  const handleConnectWallet = async () => {
    try {
      setWalletLoading(true);
      const address = await connectWallet();
      setAccount(address);
      const { contract } = await getContract();
      setContract(contract);
    } catch (error: unknown) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred';
      alert(`Error: ${errorMessage}`);
    } finally {
      setWalletLoading(false);
    }
  };

  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-100">
        <div className="text-xl font-semibold text-gray-600">Loading...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-50 bg-white/90 backdrop-blur-xl border-b border-slate-200/80 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex justify-between items-center">
            <div className="flex items-center gap-8">
              <h1 className="text-xl sm:text-2xl font-bold bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 bg-clip-text text-transparent">
                ⚔️ Portfolio Battle
              </h1>
              {isAuthenticated && account && <NavBar />}
            </div>

            <div className="flex items-center gap-3">
              {isAuthenticated ? (
                <>
                  {account && (
                    <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 bg-slate-100 rounded-xl border border-slate-200">
                      <div className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse"></div>
                      <span className="font-mono text-xs text-slate-600 font-medium">
                        {account.slice(0, 6)}...{account.slice(-4)}
                      </span>
                    </div>
                  )}
                  
                  {user?.picture && (
                    <img 
                      src={user.picture} 
                      alt={user.name} 
                      className="w-9 h-9 rounded-xl ring-2 ring-white shadow-md" 
                    />
                  )}
                  
                  {!account && (
                    <button 
                      onClick={handleConnectWallet} 
                      disabled={walletLoading} 
                      className="btn-primary text-sm"
                    >
                      {walletLoading ? "Connecting..." : "Connect Wallet"}
                    </button>
                  )}
                  {account && (
                    <button
                      onClick={() => { disconnect(); setAccount(""); setContract(null); }}
                      className="text-slate-500 hover:text-slate-900 text-sm font-medium transition-colors px-3 py-2"
                    >
                      Disconnect
                    </button>
                  )}
                  
                  <button 
                    onClick={() => logout()} 
                    className="text-slate-500 hover:text-red-600 text-sm font-medium transition-colors px-3 py-2"
                  >
                    Logout
                  </button>
                </>
              ) : (
                <button 
                  onClick={() => loginWithRedirect()} 
                  className="bg-slate-900 hover:bg-slate-800 text-white text-sm px-5 py-2.5 rounded-xl transition-all shadow-sm hover:shadow-md font-medium"
                >
                  Login
                </button>
              )}
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {!isAuthenticated ? (
          <div className="flex flex-col items-center justify-center py-20 text-center animate-fade-in">
            <div className="w-24 h-24 bg-gradient-to-br from-blue-500 to-purple-600 rounded-3xl flex items-center justify-center mb-8 text-5xl shadow-xl">
              🚀
            </div>
            <h2 className="text-4xl sm:text-5xl font-bold text-slate-900 mb-4">Welcome to Portfolio Battle</h2>
            <p className="text-xl text-slate-600 mb-10 max-w-2xl leading-relaxed">
              Compete with investors worldwide, showcase your portfolio performance, climb the leaderboard, and earn rewards.
            </p>
            <button 
              onClick={() => loginWithRedirect()} 
              className="bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white px-10 py-4 rounded-2xl text-lg font-bold transition-all shadow-xl hover:shadow-2xl transform hover:-translate-y-1"
            >
              🎯 Get Started with GitHub
            </button>
          </div>
        ) : !account ? (
          <div className="flex flex-col items-center justify-center py-20 text-center animate-fade-in">
            <div className="w-24 h-24 bg-gradient-to-br from-orange-400 to-red-500 rounded-3xl flex items-center justify-center mb-8 text-5xl shadow-xl">
              🦊
            </div>
            <h2 className="text-3xl sm:text-4xl font-bold text-slate-900 mb-4">Connect Your Wallet</h2>
            <p className="text-lg text-slate-600 mb-10 max-w-xl leading-relaxed">
              Connect your MetaMask wallet to start creating challenges, voting on portfolios, and earning ETH rewards.
            </p>
            <button 
              onClick={handleConnectWallet} 
              disabled={walletLoading} 
              className="bg-gradient-to-r from-orange-500 to-red-600 hover:from-orange-600 hover:to-red-700 text-white px-10 py-4 rounded-2xl text-lg font-bold transition-all shadow-xl hover:shadow-2xl transform hover:-translate-y-1 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {walletLoading ? "Connecting..." : "🔗 Connect MetaMask"}
            </button>
          </div>
        ) : (
          <div className="animate-fade-in space-y-6">
            <Routes>
              <Route path="/" element={
                contract ? (
                <div className="space-y-6">
                  {isOwner && <OwnerSection contract={contract} account={account} isOwner={isOwner} />}
                  {isModerator && <ModeratorSection contract={contract} account={account} isModerator={isModerator} />}
                  <PortfolioSection contract={contract} account={account} />
                  <ChallengeSection contract={contract} account={account} />
                  <VotingSection contract={contract} account={account} isVerifiedVoter={isVerifiedVoter} />
                  <RewardsSection contract={contract} account={account} />
                </div>
                ) : (
                  <div className="text-center text-gray-600">
                    Loading contract...
                  </div>
                )
              } />
              <Route path="/leaderboard" element={
                <div className="max-w-5xl mx-auto">
                  <Leaderboard contract={contract} />
                </div>
              } />
              <Route path="/profile" element={
                <div className="max-w-5xl mx-auto">
                  <Profile contract={contract} account={account} />
                </div>
              } />
            </Routes>
          </div>
        )}
      </main>
    </div>
  );
}

export default App;
