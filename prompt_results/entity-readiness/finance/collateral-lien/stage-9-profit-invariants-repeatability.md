# Stage 9 — Profit, invariants and repeatability

## Recorded fixed-seed scenario

- Seed `collateral-lien-audit-2026`, ruleset `realism_v1`, opening `buildStartingState(default catalog)` at year 0 day 1, horizon 365 days, repeat check year 1 (730 days).
- Runtime probe: **not run** (no operator authorization). The arithmetic below is `source-verified` only; it establishes formulas and impossible/possible paths, not dispatcher success.

## Source-derived cash-flow reconciliation

For a pledged asset of state-resolved value `V` cents (rounded), the loop is:

1. `record_warehouse_receipt` — no ledger, no cash. `pledge_collateral` — no ledger, no cash; writes `collateral_value:<id> = V`.
2. Borrowing headroom = `round(V × 60 / 100)` (`COLLATERAL_ADVANCE_PCT = 60`, `credit.ts:973`; `pledgedCollateralHeadroomCents`, `:1009`). This raises the line ceiling but is not cash and is not NAV.
3. `borrow_operating_line(amount = A)` — cash +A, operating_loan +A (balanced; `finance.ts:311`); debt limit checked against `operatingLineCents + headroom` and the persisted `lenderLineLimitCents` (`finance.ts:402`).
4. Each Night: `accrueInterest` applies `operatingLineRateBps` (prime 8.0% + rating spread, step-up, package spread, scaled by `lenderStandingTermFactor`, clamped to the calibrated commercial band) to the operating principal for one day (`lending-night.ts:72`, `:103`).
5. `pay_off_lien` — cash −(operating_loan ledger balance), operating_loan −same (balanced); records `lender_payoff:<id>`; **no fee**. `release_lien` — no ledger; adds `lien_release:<id>`.
6. Sale of the released lot (once it is age-safe) posts cash/revenue through the normal outlet; the lien guard is then allowed (`lienRelease` true).

Net cash over the loop is `+A − A − accrued interest = −interest`; there is no fee or rebate in the pledge/release path. The instrument therefore cannot create profit by itself; it can only enable the line and shift the cost of carry.

## NAV and settlement parity

- `computeNav` (`scoring.ts:1141`) does not read `collateral_value:` funds or `pledgedCollateralValueCents` (grep confirms no collateral/pledge reads in `scoring.ts` or `scoring-nav-helpers.ts`). A pledged stored lot is still valued once in the inventory bucket and is not double-counted as a second asset.
- `pledgedCollateralValueCents` / `pledgedCollateralHeadroomCents` only size borrowing capacity; they do not add to NAV.
- A clean year does not post a terminal forced-settlement entry; only the forced-liquidation basis calls `terminalSettlementPayout` (`scoring.ts`).
- Pledged assets remain in `state.inventory`; the sale outlet removes them only after release, so inventory and cash stay balanced.

## State invariants

- `runTick` (`tick.ts:83`, `:122`) calls `assertStateInvariants` (`state/invariants.ts:256`) after each tick; the ledger balance check rejects unbalanced postings, and `assertProgramsState` (`state/invariants-extra.ts`) rejects duplicate application keys.
- No invariant validates collateral-specific marker ordering (`collateral_pledge` vs `lien_release`), so the permanent-release behavior in LIEN-06 is legal at the state boundary rather than caught.
- `postLedgerEntry` remains the single cash authority; the payoff path posts a balanced `operating_loan`/`cash` pair.

## Repeatability and year boundary

`collateral_pledge:<id>`, `collateral_secured:<id>:<loanId>`, `lender_payoff:<id>` and `lien_release:<id>` are not year-scoped. On a second year:

- the standing and rating persist (good);
- the same asset cannot be re-pledged because `recordCollateralPledge` sees the old marker (LIEN-06);
- a term loan pledged in year 0 and refinanced in year 1 cannot be released after repayment (LIEN-05).

## Evidence matrix

| Check | Result | Evidence |
|---|---|---|
| Source-derived cash-flow path is balanced | Pass | `source-verified` |
| NAV counts pledged asset once | Pass | `source-verified` |
| Invariants run every tick | Pass | `source-verified` |
| Position/standing persist across a year boundary | Pass (state persisted) | `source-verified` |
| Same asset can be re-pledged the next year | **Fail — LIEN-06** | `source-verified` |
| Refinanced term-loan pledge remains releasable | **Fail — LIEN-05** | `source-verified` |
| Fixed-seed dispatcher run reaches terminal state | **Not runtime-probed** | — |

## Verdict for this entity

**Partially functional.** Technical support exists for the single-season loop; the repeatability path is broken by the release/refinance defects. Economic result is unproven by this source-only pass: the instrument is a zero-fee credit gate, so generic reference profitability cannot establish its economics.

