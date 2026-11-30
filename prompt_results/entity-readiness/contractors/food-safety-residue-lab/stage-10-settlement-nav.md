# Stage 10: Settlement, ledger and NAV

Re-audited against current `src/` (re-run 3). Persona: seed 1 (source reasoning only), ruleset `standard`, 365-day / 1,460-tick horizon. Evidence: source-verified; no runtime probe.

## Complete trace

| Element | Current source state |
|---|---|
| Public tool / action | `run_residue_test`, sale tools. |
| Exported schema | No caller-set amounts; fee/fine are rule-owned. |
| Registration / availability | Registered once; posting in handler. |
| Handler / dispatcher | Fee posting (:147-167), fine posting guarded by `residueFinePosted` (:168-226) and cash sufficiency check (:183). |
| Engine mutation | Balanced ledger entries (professional_fees/cash; fines/cash), updated `finance.cashCents` from `accountBalanceCents`. |
| Scheduler / Night caller | Night settlement does not re-charge; markers persist. |
| Persisted state / invariants | Ledger + `residueFinePosted` marker survive tick/year boundary; invariant hub validates. |
| Observation / alert | `feePosted`/`finePosted` flags in handler data (:239-242). |
| Ledger / NAV settlement | `ledger.ts#postLedgerEntry:141`, `#accountBalanceCents:203`; `scoring.ts#computeNav:757`, `#scoreFarmRun:968`. |
| Exact source symbols | `food-safety-residue-lab.ts#runResidueTest:147-227`; `ledger.ts#postLedgerEntry#accountBalanceCents`. |

## Stage-specific reality

Fee and fine post once through balanced `postLedgerEntry` entries; cash and NAV reflect them at the same tick. A fine is only posted when cash covers it and never twice for the same product/lot/year. Blocked or rejected lots are not counted as receivables because they never reach a settled sale. Persistence across `runTick` and the year boundary is provided by the marker key including `yearIndex` (:172).

## Evidence matrix

| Claim | Source symbol / citation | Evidence class | Gate result |
|---|---|---|---|
| Fee/fine post once via balanced entries | `food-safety-residue-lab.ts:147-201` | source-verified | full |
| Cash/NAV reflect at same tick | `ledger.ts#accountBalanceCents:203`, `scoring.ts#computeNav:757` | source-verified | full |
| Blocked lots not receivables | sale gates precede settlement | source-verified | full |

## Gate assessment

| Exposed | Reachable | Executed | Effective | Observable | Settled | Repeatable |
|---|---|---|---|---|---|---|
| full | full | full | full | full | full | full |

## Findings

- None.

## Stage verdict

Settlement is single-post, balanced and durable across ticks and the year boundary.

Legend: **source-verified** = direct read of current `src/`; **runtime-probed** = none.

## Renewal (current source, 2026-11-30)

Renewed against current `src/farmbench` on 2026-11-30: this stage is **partially functional** in current source. No High or Critical finding remains open; only Low drift. Post-remediation context: H-1 — `runResidueTest` uses `food-safety.ts#matchingWithdrawalActive` and `#residueTestOutcome`, persisting a fine. Current authoritative symbols: `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE`, `src/farmbench/engine/food-safety.ts#matchingWithdrawalActive`, `src/farmbench/engine/food-safety.ts#residueTestOutcome`. Evidence class: **source-verified** (symbol existence and wiring read directly); no runtime provider or full suite was run. See `findings-and-fixes.md` for the ranked open/resolved set.
