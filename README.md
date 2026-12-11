# Fraudtrac
Transaction Fraud Detection
problem statement:
Transaction Fraud Detector: Online payment fraud is rising. Build an
anomaly-detection prototype that scores transactions in real time and
explains why one was flagged.

**FraudTrac** is a browser-based transaction fraud detection prototype designed to identify suspicious digital payment activities using a weighted rule-based risk scoring system.

## About the Project
FraudTrac analyzes transaction details and evaluates multiple risk factors to generate a risk score between 0 and 100. It helps demonstrate how suspicious transactions can be identified, classified and explained through an interactive dashboard.

## What We Built
- **Risk Scoring:** Calculates transaction risk using weighted rules.
- **Multi-Factor Detection:** Evaluates transaction amount, location mismatch, network trust, device trust, transaction velocity, merchant category and transaction time.
- **Risk Classification:** Categorizes transactions into LOW (APPROVED), MEDIUM (REVIEW) and HIGH (FLAGGED).
- **Live Dashboard:** Displays transaction statistics, risk scores and transaction records.
- **Custom Transaction Testing:** Allows users to enter transaction details and test different scenarios.
- **Risk Explanation:** Shows the factors contributing to each transaction's risk score.
- **Analyst Controls:** Provides simulated approval and flagging options.

## Technology Stack
- HTML5
- CSS3
- JavaScript (ES6+)

## How It Works
1. Enter transaction details or use predefined test scenarios.
2. The system evaluates multiple risk indicators.
3. A weighted rule-based engine calculates the risk score.
4. The transaction is classified into a risk category.
5. The dashboard displays the result and explains the triggered risk factors.

## Project Objective
To demonstrate a simple, transparent and interactive approach to digital transaction fraud detection while understanding risk evaluation, rule-based processing and dashboard development.

## Important Note
FraudTrac is an academic prototype. It uses simulated or manually entered transactions and does not connect to real banking systems, payment gateways or machine-learning models. It does not perform actual payment blocking.

---

**Developed as part of the Portfolio Building Project.**
