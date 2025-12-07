import { useState, useEffect } from "react";
import { useContract } from "./useContract";
import { useAuth0 } from "@auth0/auth0-react";

export function useRoles() {
  const { contract } = useContract();
  const { user } = useAuth0();
  const [isOwner, setIsOwner] = useState(false);
  const [isModerator, setIsModerator] = useState(false);
  const [isVerifiedVoter, setIsVerifiedVoter] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const checkRoles = async () => {
      if (!contract || !user?.sub) {
        setLoading(false);
        return;
      }

      try {
        // Get user's Ethereum address from Auth0 metadata or use a connected wallet
        // For now, we'll check if wallet is connected
        if (window.ethereum) {
          const accounts = await window.ethereum.request({ method: "eth_accounts" });
          if (accounts.length > 0) {
            const address = accounts[0];
            
            const owner = await contract.owner();
            const moderator = await contract.moderators(address);
            const verified = await contract.verifiedVoters(address);

            setIsOwner(owner.toLowerCase() === address.toLowerCase());
            setIsModerator(moderator);
            setIsVerifiedVoter(verified);
          }
        }
      } catch (error) {
        console.error("Error checking roles:", error);
      } finally {
        setLoading(false);
      }
    };

    checkRoles();
  }, [contract, user]);

  return { isOwner, isModerator, isVerifiedVoter, loading };
}

