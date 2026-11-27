# Stage 7 — Liability

Decommission liability is now cash-relevant on divestiture, a real improvement over v1's book-only note. Within an ordinary 365-day season, however, no scheduled cash debit exists; the payable only reduces NAV unless the agent explicitly retires the enterprise.

## What works

- Conversion books `losses` debit / `accounts_payable` credit equal to `capitalCents × DIVERSIFIED_DECOMMISSION_SHARE` (`src/farmbench/engine/diversified-enterprises.ts:555-583`) and stores it on each `EnergySite` (`:593`). [[lat.md/scoring#NAV and outcomes]]
- `diversifiedDecommissionLiabilityCents` (`:348-355`) and `get_enterprise_status`' `decommissionLiabilityCents` (`src/farmbench/tools/registry/diversification.ts:363-364`) make the liability observable.
- `retire_enterprise target='energy'` pays cash: `payableCents = min(liability, accounts_payable balance)`, `cashPaidCents = min(payableCents, cash)`, posts `accounts_payable` debit / `cash` credit, and returns `releasedDecommissionLiabilityCents`, `decommissionCashPaidCents` and `unpaidDecommissionCents` (`diversification.ts:434-499`). This is a real cash mutation, not a notice.
- The same divestiture path removes the site's structures and `field.energyUse` (`:477-489`).

## What is broken or missing for an AI agent

- **F-05:** no ordinary tick or end-of-life rule debits cash for decommission; a season that keeps the site pays nothing, so the persona's "capital and decommission liability" is a book reserve in the default play.
- If `accounts_payable` or `cash` is below the liability, `unpaidDecommissionCents` is reported but no further collection path exists.
- No `retire_enterprise` step appears in any committed scenario, so the cash-payment path is source-verified only (F-02).

## How to fix

1. Add a published annual or end-of-life cash debit for the site (or rename the field to `decommissionReserveCents` and document that it is paid only on divestiture).
2. Define and test the unpaid-liability follow-up path.
3. Add a divestiture step to the energy driver and publish `decommissionCashPaidCents` in the baseline.

## Evidence

`src/farmbench/engine/diversified-enterprises.ts:348-355,555-583,593`; `src/farmbench/tools/registry/diversification.ts:363-364,427-499`; [[lat.md/enterprise-economics#Diversified enterprises]] Probe unavailable (EIO), see F-09.
