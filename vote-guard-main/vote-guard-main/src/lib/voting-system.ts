export interface VoterNode {
  userId: string;
  next: VoterNode | null;
}

export interface CandidateNode {
  id: number;
  name: string;
  votes: number;
  voters: VoterNode | null; // First voter in linked list
  lastVoter: VoterNode | null; // Last voter for O(1) append
}

export interface FraudEntry {
  userId: string;
  timestamp: string;
  action: string;
}

export class VotingSystem {
  private voterRegistry: Map<string, boolean> = new Map();
  private candidates: Map<number, CandidateNode> = new Map();
  private fraudLog: FraudEntry[] = [];
  private observers: Array<() => void> = [];

  constructor() {
    // Initialize candidates
    this.candidates.set(1, {
      id: 1,
      name: "Alice",
      votes: 0,
      voters: null,
      lastVoter: null
    });
    this.candidates.set(2, {
      id: 2,
      name: "Bob", 
      votes: 0,
      voters: null,
      lastVoter: null
    });
    this.candidates.set(3, {
      id: 3,
      name: "Charlie",
      votes: 0,
      voters: null,
      lastVoter: null
    });
  }

  // Subscribe to voting system updates
  subscribe(callback: () => void) {
    this.observers.push(callback);
    return () => {
      this.observers = this.observers.filter(obs => obs !== callback);
    };
  }

  private notify() {
    this.observers.forEach(callback => callback());
  }

  authenticateUser(userId: string): boolean {
    if (!userId.trim()) return false;
    
    if (this.voterRegistry.has(userId)) {
      if (this.voterRegistry.get(userId)) {
        this.logFraud(userId);
        return false;
      }
      return true;
    } else {
      this.voterRegistry.set(userId, false);
      return true;
    }
  }

  processVote(userId: string, candidateId: number): boolean {
    const candidate = this.candidates.get(candidateId);
    if (!candidate) return false;

    // Check if user already voted
    if (this.voterRegistry.get(userId)) {
      this.logFraud(userId);
      return false;
    }

    // Add vote
    candidate.votes += 1;
    
    // Add to linked list of voters
    const newVoter: VoterNode = {
      userId,
      next: null
    };

    if (!candidate.voters) {
      candidate.voters = newVoter;
      candidate.lastVoter = newVoter;
    } else {
      candidate.lastVoter!.next = newVoter;
      candidate.lastVoter = newVoter;
    }

    // Mark user as voted
    this.voterRegistry.set(userId, true);
    
    this.notify();
    return true;
  }

  private logFraud(userId: string) {
    const fraudEntry: FraudEntry = {
      userId,
      timestamp: new Date().toISOString(),
      action: "Multiple voting attempt"
    };
    this.fraudLog.push(fraudEntry);
    this.notify();
  }

  getCandidates(): CandidateNode[] {
    return Array.from(this.candidates.values());
  }

  getFraudLog(): FraudEntry[] {
    return [...this.fraudLog];
  }

  getTotalVotes(): number {
    return Array.from(this.candidates.values()).reduce((total, candidate) => total + candidate.votes, 0);
  }

  hasUserVoted(userId: string): boolean {
    return this.voterRegistry.get(userId) === true;
  }

  // Get voters for a candidate (traverse linked list)
  getVotersForCandidate(candidateId: number): string[] {
    const candidate = this.candidates.get(candidateId);
    if (!candidate || !candidate.voters) return [];

    const voters: string[] = [];
    let current = candidate.voters;
    while (current) {
      voters.push(current.userId);
      current = current.next;
    }
    return voters;
  }

  reset() {
    this.voterRegistry.clear();
    this.fraudLog.length = 0;
    this.candidates.forEach(candidate => {
      candidate.votes = 0;
      candidate.voters = null;
      candidate.lastVoter = null;
    });
    this.notify();
  }
}

// Global instance
export const votingSystem = new VotingSystem();