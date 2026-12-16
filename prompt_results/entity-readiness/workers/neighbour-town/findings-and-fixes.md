# Findings and fixes - `neighbour-town`, milltown

## NTN-A1 - Town has no market/trade channel, only donations (Low)

- Evidence: `TRADE_COUNTERPARTY_KINDS` excludes town (`src/farmbench/engine/community.ts:99-102`) while `DONATION_COUNTERPARTY_KINDS` includes it (`:94-97`).
- Fix: Document the town as a donation-only counterparty in the status payload.
- Positive regression: Status lists the town under donation outlets only.
- Negative regression: A trade request to the town is refused specifically.
