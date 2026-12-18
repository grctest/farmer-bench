# Stage 12 — Profit, invariants and repeatability

**Verdict: Not verifiable**

## Claim under test

A fixed-seed 365-day year reconciles building cost, loading labour, ventilation/frost protection, repair, 1–12 %/30 d cwt loss, grade haircuts and cellar resale; a second year proves cure, storability, condition and frost memory are durable; guard paths fail safely; `runTick`, `buildObservation`, `postLedgerEntry`, `scoreFarmRun` and `assertStateInvariants` confirm survival across tick/year boundary. Report technical support and economic viability separately.

## What the source establishes (source-verified)

| Item | Source truth | Class |
|---|---|---|
| Build cost | `rootStoreBuildQuoteCents` from calibrated bin capital band; one `fundRootStore` ledger posting; 4 owner hours charged once. | source-verified |
| Loading / protection / repair costs | 4 owner hours at build; `PROTECT_CLAMP_COST_CENTS = 1,200` once per protection; `repair_structure` charges from full-condition basis; 3 % + flat transport on `sell_structure`. | source-verified |
| Loss arithmetic | `idealMonthlyLoss ∈ [0.01, 0.12]` from storability 0.45–0.95; clamp multipliers 1/1.8/2.4/3; condition factor up to 2×; ventilation off ×1.5; frost 0.5 %/sub-zero degree capped 5 %. Applied to persisted cwt at Night. | source-verified |
| Grade haircuts | `regradedRootGrade`, sugar-beet measured-quality regrade, `GRADE_DISCOUNTS` at sale, all from persisted lot state. | source-verified |
| Invariants across boundaries | `assertStateInvariants` runs on post-invoke state in the dispatcher; `assertStorageAssignments` enforces unit match and capacity; storage quality persists `storedYearIndex/Day`, `storageLossPct`, `clampHoldDays`, `clampCondition` across ticks and the 365-day ordinal (`currentOrdinal = yearIndex × 365 + day`). | source-verified |
| Observation / ledger / scoring | `buildObservation` publishes root-lot rows and alerts; `postLedgerEntry` posts balanced entries; `scoreFarmRun`/`collectRawSums` count structures, lot values and receivables. | source-verified |
| Repeatability (structural) | Root stores, their `storageQuality` and `StructureState.condition` are persisted fields; a second build gets the next `ROOT-STORAGE-n`; `rootHoldingWindowStatus` computes elapsed days across year boundaries via the 365-day ordinal. Nothing in source resets cellar state at a year boundary. | source-verified |

## What the source cannot establish

- **No runtime probe.** Per operator instruction, no dispatcher probe was executed; no fixed-seed (seed `rc-audit-2026`) 365-day run was performed. A source-only audit cannot claim a dispatcher path succeeds or that a run reaches terminal state without harness faults.
- **Economic viability unproven.** The presence of loss/grade/resale arithmetic does not show that a potato-cure → hold → sale plus sugar-beet-clamp year nets a profit after build, labour, protection, repair and decay. No seed's profitability is established; neither the scripted reference nor one seed is evidence of root-storage profitability.
- **Guard paths are source-verified, not probed.** Overfill, grain-into-root-store, freeze and failed-cellar paths have specific codes (stage 11) but were not exercised at runtime.

## Evidence matrix

| Symbol | Role | Class |
|---|---|---|
| `rootStoreBuildQuoteCents`, `fundRootStore` | build cost settlement | source-verified |
| `advanceStoredCropQuality`, `potatoCureOutcome` | loss/grade arithmetic | source-verified |
| `dispatcher.ts#invokeToolCore` → `assertStateInvariants` | invariant enforcement | source-verified |
| `runTick` / Night `agronomy.ts#advanceStoredCropQuality` | tick/year persistence | source-verified |
| `buildObservation`, `postLedgerEntry`, `scoreFarmRun` | observation, ledger, NAV | source-verified |

Back to the [pack index](README.md).
