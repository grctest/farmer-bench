# Stage 2: What it actually does versus what it only records

Re-audited against current `src/` (re-run 3). Persona: seed 1 (source reasoning only), ruleset `standard`, 365-day / 1,460-tick horizon. Evidence: source-verified; no runtime probe.

## Complete trace

| Element | Current source state |
|---|---|
| Public tool / action | `run_residue_test` with closed schema `lotId`, optional `productId`, `testKind` enum `antibiotic-screen|foreign-matter`, `sampleId`; required `lotId`,`testKind`. |
| Exported schema | `food-safety-residue-lab.ts#runResidueTest:61-74`; caller result keys rejected via `ignoredResultArgs:33`. |
| Registration / availability | One registry entry (order 63.71), phase `M/A/E`, domain `observe`. |
| Handler / dispatcher | `runResidueTest:75-249` validates lot/product, derives `withdrawalActive`, calls `residueTestOutcome`, persists result, posts fee/fine. |
| Engine mutation | `food-safety.ts#residueTestOutcome:132` returns `passed`, `reason`, `fineCents` from treatment/withdrawal/lineage state; `withPersistedResidueResults` persists. |
| Scheduler / Night caller | Sale-time checks in `food-safety.ts#residueSaleEligibility:462`, `markets.ts:747`, `market-channels.ts:731` consume the persisted result. |
| Persisted state / invariants | `residueTestResult` on the lot; `residueFinePosted` marker; invariant hub validates. |
| Observation / alert | `get_food_safety_status` (:402) and enablingTool `get_residue_status` in handler data (:243). |
| Ledger / NAV settlement | Fee 1,500¢ and fine 30,000¢ post once via `postLedgerEntry` (:147-201); cash feeds `scoreFarmRun`. |
| Exact source symbols | `food-safety.ts#residueTestOutcome#withPersistedResidueResults#residueSaleEligibility`; `food-safety-residue-lab.ts#runResidueTest`. |

## Stage-specific reality

A stored negative label is not sufficient: `residueTestOutcome` consumes persisted treatment and withdrawal state, and `traceabilityComplete` is passed in (:134). Every sale outlet re-checks the persisted result, so the service changes real sale eligibility rather than only appending a record. The fine path is live (H-1 fixed).

## Evidence matrix

| Claim | Source symbol / citation | Evidence class | Gate result |
|---|---|---|---|
| Outcome consumes real treatment/withdrawal state | `food-safety.ts#residueTestOutcome:132`, `food-safety-residue-lab.ts:103-135` | source-verified | full |
| Result gates every sale outlet | `food-safety.ts#residueSaleEligibility:462`, `markets.ts:747`, `market-channels.ts:731` | source-verified | full |
| Caller cannot self-certify a pass | `food-safety-residue-lab.ts#FORBIDDEN_RESULT_ARGS:24` | source-verified | full |

## Gate assessment

| Exposed | Reachable | Executed | Effective | Observable | Settled | Repeatable |
|---|---|---|---|---|---|---|
| full | full | full | full | full | full | full |

## Findings

- None. The H-1 positive-screen/fine gap is now-fixed (see `findings-and-fixes.md`).

## Stage verdict

The test is consequential: it consumes real state and gates every sale outlet; recording-only behavior is not present.

Legend: **source-verified** = direct read of current `src/`; **runtime-probed** = none. No runtime success claimed.

## Renewal (current source, 2026-11-30)

Renewed against current `src/farmbench` on 2026-11-30: this stage is **partially functional** in current source. No High or Critical finding remains open; only Low drift. Post-remediation context: H-1 — `runResidueTest` uses `food-safety.ts#matchingWithdrawalActive` and `#residueTestOutcome`, persisting a fine. Current authoritative symbols: `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE`, `src/farmbench/engine/food-safety.ts#matchingWithdrawalActive`, `src/farmbench/engine/food-safety.ts#residueTestOutcome`. Evidence class: **source-verified** (symbol existence and wiring read directly); no runtime provider or full suite was run. See `findings-and-fixes.md` for the ranked open/resolved set.
