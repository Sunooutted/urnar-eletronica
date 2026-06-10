export type Role = 'Presidente' | 'Governador';

export interface Candidate {
  id: string;
  name: string;
  number: string;
  party: string;
  role: Role;
  photoUrl: string;
}

export interface Vote {
  candidateId: string;
  role: Role;
  timestamp: any;
}

export interface Voter {
  userId: string;
  votedRoles: string[];
}
