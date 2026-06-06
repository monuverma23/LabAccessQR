
export interface SportsEvent {
  id: string;
  title: string;
  date: string;
  location: string;
  type: 'Tournament' | 'Match' | 'Practice';
}

export interface ContactFormData {
  fullName: string;
  email: string;
  subject: string;
  message: string;
}

export interface PlayerRegistration {
  fullName: string;
  email: string;
  sport: string;
  experience: string;
}
