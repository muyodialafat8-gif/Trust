
# TRUST Payment Integration Plan

## Currency
Ugandan Shillings (UGX).

## Supported providers
1. MTN Mobile Money Uganda
2. Airtel Money Uganda

## Payment operations
- Member deposits
- Member withdrawals
- Loan funding
- Loan repayments
- Payment status tracking
- Transaction receipts

## Provider configuration

Provider credentials must be stored as private Supabase Edge Function secrets.

Never put API secrets in:
- index.html
- config.js
- GitHub
- Public frontend code

## MTN Mobile Money requirements

- Official MTN MoMo developer account
- API user
- API key
- Subscription key
- Collection API configuration
- Disbursement API configuration
- Callback URL
- Production approval

## Airtel Money requirements

- Official Airtel Money merchant/developer access
- Client ID
- Client secret
- Merchant configuration
- Collection API configuration
- Disbursement API configuration
- Callback URL
- Production approval

## Required payment security

Every payment must:
- Have a unique transaction reference.
- Be linked to the correct TRUST member.
- Be verified through the provider's server response.
- Verify callback authenticity.
- Prevent duplicate processing.
- Record successful and failed transactions.
- Maintain an auditable financial ledger.

## Loan profit distribution

For a successfully completed loan:

- 30% of the agreed loan profit goes to TRUST management.
- 70% goes to contributors according to their funding shares.

The calculation and distribution must happen on the secure backend.

## Testing before launch

1. Test provider sandbox environments.
2. Test successful payments.
3. Test failed and cancelled payments.
4. Test duplicate callbacks.
5. Test withdrawals and repayments.
6. Reconcile payment records with provider statements.
7. Complete security review.

## Current status

Payment foundation uploaded.

Real MTN and Airtel transactions are NOT enabled.

TRUST must not accept real money until integration and financial settlement have been implemented, tested and approved.
