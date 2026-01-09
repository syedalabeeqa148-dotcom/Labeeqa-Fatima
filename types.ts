
export enum CardType {
  PUBLIC = 'PUBLIC',
  STUDENT = 'STUDENT'
}

export interface ICard {
  id: string;
  holderName: string;
  balance: number;
  type: CardType;
  issueDate: string;
  studentId?: string;
  institution?: string;
}

export interface ITicket {
  id: string;
  startStop: number;
  endStop: number;
  baseFare: number;
  distFare: number;
  totalFare: number;
  timestamp: string;
  paymentMethod: 'CASH' | 'CARD';
  cardId?: string;
}

export interface SystemStats {
  cardsIssued: number;
  ticketsSold: number;
  totalRevenue: number;
}

export const FARE_CONFIG = {
  BASE_FARE: 0.00,
  PER_STOP_FARE: 4.62,
  STUDENT_DISCOUNT: 0.5,
  TOTAL_STOPS: 26
};
