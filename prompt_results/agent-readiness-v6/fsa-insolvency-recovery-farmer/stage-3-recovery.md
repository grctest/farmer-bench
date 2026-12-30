# Stage 3 — Recovery

## Scope

`insolvencyRecovery` computes a **single** recovery amount feeding `terminalSettlementPayout`; one
terminal recovery must be executed for the season.

## Verdict

**Partially functional.** `insolvencyRecovery` computes one `recoveredCents` amount from the
forced-liquidation breakdown, and `terminalSettlementPayout` feeds `payoutCents` from it. But the
settlement is executed nowhere: the only non-reader caller is the season harness
(`executeAttempt` → `terminalSettlementPosting`), which returns a manifest payload without posting to
the ledger or mutating state. This is **FSA-01 (still open)**.

## Evidence matrix

| Gate | Result | Evidence | Class |
|---|---|---|---|
| Exposed | `get_insolvency_status` publishes `recoveredCents`, `dischargedCents`, `remainingDebtCents`, `payoutCents` (read-only, `advisoryOnly:true`) | `financeToolEntries` order 36.5 | source-verified |
| Reachable | Reachable when `bankruptcyReason(state) !== null` (any of the four documented reasons) | `get_insolvency_status` invoke | source-verified |
| Executed | **Fails for the agent.** No tool executes the settlement; `terminalSettlementPosting` is called only from `executeAttempt` | callers grep of `terminalSettlementPayout`/`terminalSettlementPosting` | source-verified |
| Effective | One recovery amount derived from the forced-liquidation breakdown and ordered classes; `creditorSettledCents = insolvency.recoveredCents` caps the owner payout | `insolvencyRecovery`, `terminalSettlementPayout` | source-verified |
| Observable & recoverable | Published via `get_insolvency_status`; not published in `Observation` | `buildObservation` has no insolvency payload | source-verified |
| Settled & durable | **Fails.** `terminalSettlementPosting` constructs `{accountId:'cash',debit}` / `{accountId:'capital_gains',credit}` but never calls `postLedgerEntry`; `cashAfterCents` is a scalar, `cashCents`/ledger unchanged | `src/farmbench/season/attempt.ts#terminalSettlementPosting` (no `postLedgerEntry` import/use) | source-verified |
| Repeatable & economical | Pure computation is repeatable with identical inputs; with no posting there is no once-key or replay protection because there is nothing to dedupe | `insolvencyRecovery`, `terminalSettlementPayout` | source-verified |

## Complete trace

| Dimension | Detail | Source symbol | Class |
|---|---|---|---|
| Public tool / action & schema | `get_insolvency_status` (schema as Stage 1); output includes `recoveredCents`, `dischargedCents`, `remainingDebtCents`, `payoutCents`, `advisoryOnly:true`. No settlement tool exists. | `src/farmbench/tools/registry/finance.ts#get_insolvency_status` | source-verified |
| Registration & availability | Order 36.5; `phase:'*'`; retained post-bankruptcy as a read-only tool. | `src/farmbench/tools/registry.ts` | source-verified |
| Handler | `invoke`: `terminalSettlementPayout(state, undefined, absoluteRunDay(yearIndex, day))` → `assessment = terminalNavAssessment(...)` → `insolvencyRecovery({debtCents, assetsCents, recoveriesCents})`. | `src/farmbench/engine/scoring.ts#terminalSettlementPayout` | source-verified |
| Engine mutation | None in the read path. `attempt.ts#terminalSettlementPosting` returns `{settlement, ledgerEntries, cashAfterCents}` only; `executeAttempt` copies it into the manifest (`AttemptSettlementManifest.terminalSettlement`). No ledger post and no state write. | `src/farmbench/season/attempt.ts#terminalSettlementPosting`, `#executeAttempt` | source-verified |
| Scheduler / Night caller | None. Night does not settle insolvency; it only records the bankruptcy fields (Stage 1). | `src/farmbench/engine/finance-system.ts#createFinanceSystem` | source-verified |
| Persisted state & invariants | No settlement state or once-key is persisted. The manifest carries `terminalSettlement` outside `FarmState`. | `src/farmbench/season/attempt.ts#AttemptSettlementManifest` | source-verified |
| Observation / alert | Tool-only readout (`advisoryOnly:true`). No observation slice entry. | `src/farmbench/engine/observe.ts#buildObservation` | source-verified |
| Ledger / NAV settlement | `terminalSettlementPayout` caps `payoutCents` at `residualAssetsCents = assetsCents - recoveredCents` and returns `settled:true` when `liquidationDay` is undefined. The payout is never posted; NAV is reported on the forced basis by `scoreFarmRun`/`navSnapshot` independently of the payout. | `src/farmbench/engine/scoring.ts#terminalSettlementPayout`, `#scoreFarmRun`; `src/farmbench/season/attempt.ts#terminalSettlementPosting` | source-verified |

## Recovery arithmetic (source-verified)

- `assetsCents = navAssetTotalCents(forcedLiquidationBreakdown(state))`; `debtCents =
  navLiabilityTotalCents(liquidation)`.
- `recoveriesCents` (in `terminalSettlementPayout`) currently sums only five classes:
  - `cash`: `liquidation.cash + (liquidation.margin ?? 0)`
  - `equipment`: `liquidation.machinery + (automationAssets ?? 0) + (sensors ?? 0)`
  - `land`: `liquidation.land + (waterRights ?? 0)`
  - `livestock`: `liquidation.livestock`
  - `inventory`: `inventory + growingCrops + perennialStands + receivables + prepaidExpenses + coopEquity + (ecosystemCredits ?? 0)`
- `insolvencyRecovery` sorts those keys through `liquidationPriority`, folds `debtDischarge` over
  them, and returns `recoveredCents` and `remainingDebtCents`.
- `navAssetTotalCents` also includes `structures`, `apiary`, `weanedHeadPremium`,
  `environmentalQuality`, `npcCapacityAdjustmentCents` and `certificationNavCents`, which are absent
  from the recoveries map. That is **FSA-02**, and it lets a state report `payoutCents > 0` while
  `remainingDebtCents > 0`.

## Status

- Evidence class: `source-verified`; no `runtime-probed` evidence.
- Outcome: **single recovery is computed correctly as a function but is never executed by an agent
  call or posted to the ledger.**

