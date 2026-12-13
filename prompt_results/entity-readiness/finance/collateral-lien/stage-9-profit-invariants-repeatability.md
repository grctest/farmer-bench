# Stage 9 - Profit, invariants and repeatability

Evidence class: source-verified unless labelled otherwise. Runtime: not re-probed.

## No executed run

No fixed-seed 365-day year was run (source-only rules); the persona is recorded as **not
executed**. No collateral-specific committed artifact exists.

## Invariants

- Ledger balance: every post goes through `postLedgerEntry` (balanced). Pledge itself posts
  nothing; payoff posts a balanced operating-loan/cash pair; waiver fees post a balanced
  professional-fees/cash pair.
- Cash parity: `finance.cashCents` is re-derived from the ledger after each post.
- NAV parity: pledged lots keep inventory NAV; `pledgedCollateralValueCents` only raises the
  operating-line headroom at the advance rate (LC-16: scoring is lien-agnostic). Pledged
  assets are not double counted.
- Application markers are plain strings with deterministic keys; pledge is idempotent;
  release requires payoff.
- `deriveCollateralFunds` drops released collateral from the funds map, so the borrowing
  base cannot keep counting a released asset.
- `assertStateInvariants` covers the ledger, cash parity and the optional state seams; the
  collateral markers live in `programsState.applications`, which is a string list.

## Repeatability

- The annual cycle repeats: day 306 re-check, waiver/cure/default markers per year, and
  prior-year breach markers are dropped.
- Guard paths fail safely (stage 8).
- A second pledge/release cycle is possible.

## Economics

- Technical support: partially supported.
- Economic viability: **not established**. Collateral is a credit-enabler, not a revenue
  stream: it raises the borrowing base at the advance rate and the cost is interest and fees.
  No run or reference artifact establishes a positive expected effect.

## Evidence matrix

| Claim | Evidence | Class |
| --- | --- | --- |
| Balanced postings | `postLedgerEntry`; payoff/waiver branches | source-verified |
| NAV parity | `scoring.ts`; `pledgedCollateralValueCents` (LC-16) | source-verified |
| Funds drop released collateral | `lender.ts#deriveCollateralFunds` | source-verified |
| Annual cycle repeats | `checkLenderCovenants` year-stamped markers | source-verified |

## Verdict

Partially functional: the state accounting is durable, but the gate is not structurally enforced (LIEN-05). Economics not established.
