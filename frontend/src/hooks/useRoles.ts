import { useState, useEffect } from "react";
import { useContract } from "./useContract";
import { useAuth0 } from "@auth0/auth0-react";
import { useAccount } from "wagmi";

export function useRoles() {
  const { contract } = useContract();
  const { user } = useAuth0();
  const { address } = useAccount();
  const [isOwner, setIsOwner] = useState(false);
  const [isModerator, setIsModerator] = useState(false);
  const [isVerifiedVoter, setIsVerifiedVoter] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const checkRoles = async () => {
      if (!contract || !user?.sub || !address) {
        setLoading(false);
        return;
      }

      try {
        const owner = await contract.read.owner();
        const moderator = await contract.read.moderators([address]);
        const verified = await contract.read.verifiedVoters([address]);

        setIsOwner(owner.toLowerCase() === address.toLowerCase());
        setIsModerator(Boolean(moderator));
        setIsVerifiedVoter(Boolean(verified));
      } catch (error) {
        console.error("Error checking roles:", error);
      } finally {
        setLoading(false);
      }
    };

    checkRoles();
  }, [contract, user, address]);

  return { isOwner, isModerator, isVerifiedVoter, loading };
}

