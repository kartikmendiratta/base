import { useState, useEffect } from "react";
import { useAuth0 } from "@auth0/auth0-react";
import { getContract, connectWallet } from "./utils/contract";
import { PortfolioSection } from "./components/PortfolioSection";
import { ChallengeSection } from "./components/ChallengeSection";
import { VotingSection } from "./components/VotingSection";
import { ModeratorSection } from "./components/ModeratorSection";
import { OwnerSection } from "./components/OwnerSection";
import { RewardsSection } from "./components/RewardsSection";
import { useRoles } from "./hooks/useRoles";
import "./App.css";

function App() {
  const { isAuthenticated, loginWithRedirect, logout, user, isLoading: authLoading } = useAuth0();
  const { isOwner, isModerator, isVerifiedVoter } = useRoles();
  const [account, setAccount] = useState<string>("");
  const [contract, setContract] = useState<any>(null);
  const [walletLoading, setWalletLoading] = useState(false);
  const [updateTrigger, setUpdateTrigger] = useState(0);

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
    } catch (error: any) {
      alert(`Error: ${error.message}`);
    } finally {
      setWalletLoading(false);
    }
  };

  const handleUpdate = () => {
    setUpdateTrigger(prev => prev + 1);
  };

  if (authLoading) {
    return (
      <div className="app">
        <div className="loading">Loading...</div>
      </div>
    );
  }

  return (
    <div className="app">
      <header className="header">
        <h1>🎯 Portfolio Battle</h1>
        <div className="header-actions">
          {isAuthenticated ? (
            <>
              <div className="user-info">
                {user?.picture && <img src={user.picture} alt={user.name} className="user-avatar" />}
                <span>{user?.name || user?.email}</span>
                {account && (
                  <span className="wallet-address">
                    {account.slice(0, 6)}...{account.slice(-4)}
                  </span>
                )}
              </div>
              {!account && (
                <button onClick={handleConnectWallet} disabled={walletLoading} className="connect-btn">
                  {walletLoading ? "Connecting..." : "Connect Wallet"}
                </button>
              )}
              <button onClick={() => logout()} className="btn-logout">
                Logout
              </button>
            </>
          ) : (
            <button onClick={() => loginWithRedirect()} className="connect-btn">
              Login with GitHub
            </button>
          )}
        </div>
      </header>

      <main className="main">
        {!isAuthenticated ? (
          <div className="welcome">
            <h2>Welcome to Portfolio Battle</h2>
            <p>Connect your GitHub account to get started</p>
            <button onClick={() => loginWithRedirect()} className="btn btn-large">
              Login with GitHub
            </button>
          </div>
        ) : !account ? (
          <div className="welcome">
            <h2>Connect Your Wallet</h2>
            <p>Please connect your MetaMask wallet to interact with the contract</p>
            <button onClick={handleConnectWallet} disabled={walletLoading} className="btn btn-large">
              {walletLoading ? "Connecting..." : "Connect Wallet"}
            </button>
          </div>
        ) : (
          <div className="dashboard">
            {isOwner && <OwnerSection contract={contract} account={account} isOwner={isOwner} onUpdate={handleUpdate} />}
            {isModerator && <ModeratorSection contract={contract} account={account} isModerator={isModerator} onUpdate={handleUpdate} />}
            <PortfolioSection contract={contract} account={account} onUpdate={handleUpdate} />
            <ChallengeSection contract={contract} account={account} onUpdate={handleUpdate} />
            <VotingSection contract={contract} account={account} isVerifiedVoter={isVerifiedVoter} onUpdate={handleUpdate} />
            <RewardsSection contract={contract} account={account} onUpdate={handleUpdate} />
          </div>
        )}
      </main>
    </div>
  );
}

export default App;
