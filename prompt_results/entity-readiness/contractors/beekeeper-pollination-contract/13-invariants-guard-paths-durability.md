# 13 — Invariants, guard paths and 365-day durability

## Scope

`assertStateInvariants` after acceptance, after `runTick` and across the year boundary; over-capacity, duplicate-year, insufficient-colony and wrong-phase paths fail safely; a fixed-seed 365-day run reaches terminal state without harness faults or money minting.

## Evidence matrix

| Element | Source symbol | Evidence class |
|---|---|---|
| Invariant hub | `src/farmbench/engine/state/invariants.ts#assertStateInvariants` (domain `apiary contracts` → `assertApiaryContracts`) | source-verified |
| Contract invariants | `src/farmbench/engine/state/invariants-livestock.ts#assertApiaryContracts`: id uniqueness, year/day bounds, `acceptedDay < startDay` for same year, live colonies for accepted, settlement recomputation, overlapping-colony rejection | source-verified |
| Run-tick validation | `src/farmbench/engine/tick.ts#runTick` always runs `assertSummaryInvariants`, full hub when `validate !== false` | source-verified |
| Year boundary | `acceptedYearIndex <= yearIndex`; settlement matches `completedClock.yearIndex`; contracts pruned after retention | source-verified |
| Guard codes | `OVER_CAPACITY`, `DUPLICATE_YEAR`, `NO_LIVING_COLONIES`, `POLLINATION_WINDOW_ELAPSED`, `STALE_OFFER`, `UNKNOWN_FIELD`, `PRECONDITION_FAILED`, `INSUFFICIENT_FUNDS` | source-verified |
| No money mint | reachable internal contracts post no ledger entries; ledger once-keys guard any non-internal posting | source-verified |
| Colony loss reconciliation | `#reconcileApiaryContractsAfterColonyLoss` cancels accepted contracts with refund once + notice | source-verified |
| 365-day run | no runtime probe executed (per prompt: do not run bun test or a live model provider) | not verified |

## Trace

Acceptance writes a contract whose invariants (`acceptedDay < startDay`, live colony ids, no overlapping colony shares) pass; the hub runs at the end of every tick and at Night. Invalid state is rejected with `TypeError` naming the contract. Guard paths return specific non-destructive codes and leave state unchanged. Settlement/reconcile/prune paths are covered by once-keys so replayed Nights cannot double-post. A full 365-day fixed-seed run was not executed, so terminal-state durability is asserted from source and the committed unit tests only.

## Verdict

**Source-verified, not runtime-probed.** Invariants and guard paths look sound; no harness-fault or money-mint path was found in the reachable flow. The 365-day run claim remains unverified at runtime.

## Findings

- No invariant defect found; `F-01` remains the central functional gap.
