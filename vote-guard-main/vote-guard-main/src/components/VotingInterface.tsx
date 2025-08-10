import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { useToast } from "@/hooks/use-toast";
import { votingSystem, type CandidateNode, type FraudEntry } from "@/lib/voting-system";
import { Shield, Users, AlertTriangle, CheckCircle, Vote } from "lucide-react";

export default function VotingInterface() {
  const [userId, setUserId] = useState("");
  const [selectedCandidate, setSelectedCandidate] = useState<number | null>(null);
  const [candidates, setCandidates] = useState<CandidateNode[]>([]);
  const [fraudLog, setFraudLog] = useState<FraudEntry[]>([]);
  const [totalVotes, setTotalVotes] = useState(0);
  const [hasVoted, setHasVoted] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    const updateData = () => {
      setCandidates(votingSystem.getCandidates());
      setFraudLog(votingSystem.getFraudLog());
      setTotalVotes(votingSystem.getTotalVotes());
      if (userId) {
        setHasVoted(votingSystem.hasUserVoted(userId));
      }
    };

    updateData();
    const unsubscribe = votingSystem.subscribe(updateData);
    return unsubscribe;
  }, [userId]);

  const handleVote = () => {
    if (!userId.trim()) {
      toast({
        title: "Authentication Required",
        description: "Please enter your User ID to vote.",
        variant: "destructive",
      });
      return;
    }

    if (selectedCandidate === null) {
      toast({
        title: "No Candidate Selected",
        description: "Please select a candidate to vote for.",
        variant: "destructive",
      });
      return;
    }

    if (!votingSystem.authenticateUser(userId)) {
      toast({
        title: "Fraud Detected!",
        description: "This User ID has already voted. Multiple voting attempts are logged.",
        variant: "destructive",
      });
      return;
    }

    if (votingSystem.processVote(userId, selectedCandidate)) {
      const candidate = candidates.find(c => c.id === selectedCandidate);
      toast({
        title: "Vote Recorded!",
        description: `Thank you for voting for ${candidate?.name}!`,
        variant: "default",
      });
      setHasVoted(true);
    } else {
      toast({
        title: "Vote Failed",
        description: "There was an error processing your vote. Please try again.",
        variant: "destructive",
      });
    }
  };

  const getVotePercentage = (votes: number) => {
    return totalVotes > 0 ? (votes / totalVotes) * 100 : 0;
  };

  return (
    <div className="min-h-screen bg-background p-4">
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Header */}
        <div className="text-center space-y-2">
          <h1 className="text-4xl font-bold text-foreground flex items-center justify-center gap-2">
            <Vote className="h-8 w-8 text-primary" />
            Secure Voting System
          </h1>
          <p className="text-muted-foreground">Real-time voting with fraud detection and transparent counting</p>
        </div>

        {/* Fraud Alert */}
        {fraudLog.length > 0 && (
          <Card className="border-vote-fraud bg-vote-fraud/5">
            <CardHeader className="pb-3">
              <CardTitle className="text-vote-fraud flex items-center gap-2">
                <AlertTriangle className="h-5 w-5" />
                Security Alert
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm">
                {fraudLog.length} fraud attempt{fraudLog.length !== 1 ? 's' : ''} detected and logged.
              </p>
            </CardContent>
          </Card>
        )}

        <div className="grid md:grid-cols-2 gap-6">
          {/* Voting Panel */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Shield className="h-5 w-5 text-primary" />
                Cast Your Vote
              </CardTitle>
              <CardDescription>
                Enter your credentials and select your candidate
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="userId">User ID</Label>
                <Input
                  id="userId"
                  value={userId}
                  onChange={(e) => setUserId(e.target.value)}
                  placeholder="Enter unique ID (e.g., user1, user2, etc.)"
                  disabled={hasVoted}
                />
                <p className="text-xs text-muted-foreground">
                  💡 Use different User IDs to test multiple votes (fraud detection prevents duplicate voting)
                </p>
              </div>

              {hasVoted ? (
                <div className="text-center py-8 space-y-4">
                  <CheckCircle className="h-12 w-12 text-vote-success mx-auto" />
                  <p className="text-vote-success font-medium">Vote Successfully Recorded</p>
                  <p className="text-sm text-muted-foreground">Thank you for participating!</p>
                  
                  <div className="pt-4 border-t space-y-2">
                    <p className="text-sm font-medium">Want to test another vote?</p>
                    <Button 
                      variant="outline" 
                      onClick={() => {
                        setUserId("");
                        setSelectedCandidate(null);
                        setHasVoted(false);
                      }}
                      className="w-full"
                    >
                      Vote with Different User ID
                    </Button>
                  </div>
                </div>
              ) : (
                <>
                  <div className="space-y-3">
                    <Label>Select Candidate</Label>
                    {candidates.map((candidate) => (
                      <div
                        key={candidate.id}
                        className={`p-3 rounded-lg border cursor-pointer transition-all ${
                          selectedCandidate === candidate.id
                            ? 'border-primary bg-primary/5'
                            : 'border-border hover:border-primary/50'
                        }`}
                        onClick={() => setSelectedCandidate(candidate.id)}
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-medium">{candidate.name}</span>
                          <Badge variant={selectedCandidate === candidate.id ? "default" : "secondary"}>
                            {candidate.votes} votes
                          </Badge>
                        </div>
                      </div>
                    ))}
                  </div>

                  <Button 
                    onClick={handleVote}
                    className="w-full"
                    disabled={!userId.trim() || selectedCandidate === null}
                  >
                    Cast Vote
                  </Button>
                </>
              )}
            </CardContent>
          </Card>

          {/* Live Results */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Users className="h-5 w-5 text-primary" />
                Live Results
              </CardTitle>
              <CardDescription>
                Real-time vote count and statistics
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="text-center p-4 bg-muted rounded-lg">
                <div className="text-2xl font-bold text-primary">{totalVotes}</div>
                <div className="text-sm text-muted-foreground">Total Votes Cast</div>
              </div>

              <div className="space-y-4">
                {candidates.map((candidate) => {
                  const percentage = getVotePercentage(candidate.votes);
                  return (
                    <div key={candidate.id} className="space-y-2">
                      <div className="flex justify-between items-center">
                        <span className="font-medium">{candidate.name}</span>
                        <span className="text-sm text-muted-foreground">
                          {candidate.votes} ({percentage.toFixed(1)}%)
                        </span>
                      </div>
                      <Progress value={percentage} className="h-2" />
                    </div>
                  );
                })}
              </div>

              {fraudLog.length > 0 && (
                <div className="pt-4 border-t">
                  <div className="text-sm font-medium text-vote-fraud mb-2">
                    Security Events ({fraudLog.length})
                  </div>
                  <div className="space-y-1 max-h-32 overflow-y-auto">
                    {fraudLog.slice(-3).map((entry, index) => (
                      <div key={index} className="text-xs p-2 bg-vote-fraud/5 rounded">
                        <div className="font-medium">User: {entry.userId}</div>
                        <div className="text-muted-foreground">
                          {new Date(entry.timestamp).toLocaleString()}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Admin Panel */}
        <Card>
          <CardHeader>
            <CardTitle>System Administration</CardTitle>
            <CardDescription>
              Manage voting system and view detailed analytics
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="text-center p-4 bg-vote-neutral rounded-lg">
                <div className="text-lg font-bold">{candidates.length}</div>
                <div className="text-sm text-muted-foreground">Candidates</div>
              </div>
              <div className="text-center p-4 bg-vote-success/10 rounded-lg">
                <div className="text-lg font-bold text-vote-success">{totalVotes}</div>
                <div className="text-sm text-muted-foreground">Valid Votes</div>
              </div>
              <div className="text-center p-4 bg-vote-fraud/10 rounded-lg">
                <div className="text-lg font-bold text-vote-fraud">{fraudLog.length}</div>
                <div className="text-sm text-muted-foreground">Fraud Attempts</div>
              </div>
            </div>
            
            <div className="mt-4">
              <Button 
                variant="outline" 
                onClick={() => {
                  votingSystem.reset();
                  setUserId("");
                  setSelectedCandidate(null);
                  setHasVoted(false);
                  toast({
                    title: "System Reset",
                    description: "All votes and fraud logs have been cleared.",
                  });
                }}
                className="w-full"
              >
                Reset Voting System
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}