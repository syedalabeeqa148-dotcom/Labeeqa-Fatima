export const cppSnippets = {
  inheritance: `// Base Class
class BusAccount {
protected:
    string id;
    float balance;
public:
    virtual float calculateFare(int stops) = 0; // Pure Virtual
    void deduct(float amount) { balance -= amount; }
};

// Derived Class
class StudentAccount : public BusAccount {
public:
    float calculateFare(int stops) override {
        // Calculated strictly by distance (4.62/stop)
        return (stops * 4.62) * 0.5; // 50% discount
    }
};`,
  encapsulation: `class BusCard {
private:
    float balance;
    string holderName;

public:
    void setBalance(float b) {
        if (b >= 0) balance = b;
    }
    float getBalance() { return balance; }
};`,
  polymorphism: `BusAccount* myCard = new StudentAccount();
// Calls StudentAccount's version at runtime
// Fare is strictly (stops * 4.62) * 0.5
float fare = myCard->calculateFare(10);`,
  abstraction: `// User doesn't need to know internal 
// fare formula, just calls simple method
card.pay(stops);`
};