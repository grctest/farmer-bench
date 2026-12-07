# Stage 2 - Pledge

Can the agent file lender documents so an asset becomes pledged collateral with no release?

## Evidence matrix

| Check | Result | Evidence | Class |
| --- | --- | --- | --- |
| Pledge tool exists and is callable | Yes | `src/farmbench/tools/registry/finance-credit.ts:747` | source-verified |
| Pledge marker written | Yes | `src/farmbench/tools/registry/finance-credit.ts:827` | source-verified |
| Collateral must resolve to a real asset | Yes | `src/farmbench/tools/registry/finance-credit.ts:795-810` | source-verified |
| Stored grain needs a warehouse receipt | Yes | `src/farmbench/tools/registry/finance-credit.ts:777-794` | source-verified |
| Pledge-then-block-then-release works end-to-end | Yes | `tests/unit/engine/p1-lien-covenants.test.ts:25-47` | committed-artifact |

## Per-stage trace

- **Tool/schema**: `pledge_collateral` (`phase:'M/A/E'`), args `collateralId`, optional `loanId`; alias `record_collateral_pledge` (`finance-credit.ts:1344`).
- **Registration/availability**: registered, phase-gated to morning/afternoon/evening.
- **Handler**: validates the id, checks the warehouse receipt for stored lots, resolves value, records the pledge and recomputes borrowing headroom (`:811-856`).
- **Engine mutation**: appends `collateral_pledge:<id>` and writes `collateral_<id>_value` funds.
- **Scheduler/Night caller**: Night pending-pledge settlement also writes pledges (`src/farmbench/engine/finance.ts:777`).
- **Persisted state/invariants**: marker is a plain string in `applications`; no new invariant.
- **Observation/alert**: a `COLLATERAL_PLEDGED` notice is appended.
- **Ledger/NAV**: no ledger posting; affects credit headroom only.
- **Source symbol**: `src/farmbench/tools/registry/finance-credit.ts#financeCreditToolEntries`.
- **Evidence class**: source-verified; committed-artifact for the spec.

## What works

Pledging is real, validated and reaches the same marker the sale guard reads. The committed spec pledges a machine and then observes the sale blocked.

## What is broken or missing

None found. `loanId` is descriptive only (echoed back), but the borrowing-base headroom is recomputed from the collateral value, so the pledge has a real economic effect.

## Fix

None.
