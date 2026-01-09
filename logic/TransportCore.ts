import { CardType, FARE_CONFIG, ICard } from '../types';

/**
 * Encapsulation: Abstracting the core Account logic.
 * This class mimics the C++ Base Class.
 */
export abstract class BusAccount {
  protected id: string;
  protected holderName: string;
  protected balance: number;

  constructor(id: string, name: string, initialBalance: number) {
    this.id = id;
    this.holderName = name;
    this.balance = initialBalance;
  }

  public abstract calculateFare(stops: number): number;

  public deduct(amount: number): boolean {
    if (this.balance >= amount) {
      this.balance -= amount;
      return true;
    }
    return false;
  }

  public getBalance(): number { return this.balance; }
  public getName(): string { return this.holderName; }
  public getId(): string { return this.id; }
}

/**
 * Inheritance: Specialized account types.
 */
export class PublicAccount extends BusAccount {
  public calculateFare(stops: number): number {
    // Pure Distance Model
    return stops * FARE_CONFIG.PER_STOP_FARE;
  }
}

export class StudentAccount extends BusAccount {
  private studentId: string;
  private institution: string;

  constructor(id: string, name: string, balance: number, sid: string, inst: string) {
    super(id, name, balance);
    this.studentId = sid;
    this.institution = inst;
  }

  public calculateFare(stops: number): number {
    // Pure Distance Model with 50% discount
    const fullFare = stops * FARE_CONFIG.PER_STOP_FARE;
    return fullFare * FARE_CONFIG.STUDENT_DISCOUNT;
  }

  public getStudentId(): string { return this.studentId; }
}