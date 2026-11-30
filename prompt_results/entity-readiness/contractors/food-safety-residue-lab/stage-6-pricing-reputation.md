# Stage 6: Pricing and reputation

Re-audited against current `src/` (re-run 3). Persona: seed 1 (source reasoning only), ruleset `standard`, 365-day / 1,460-tick horizon. Evidence: source-verified; no runtime probe.

## Complete trace

| Element | Current source state |
|---|---|
| Public tool / action | `run_residue_test`; `get_food_safety_status`. |
| Exported schema | `productId` is optional and caller-supplied but only selects which residue-tested product; it cannot set fee/fine. |
| Registration / availability | Registered once; fee/fine constants are rule-owned. |
| Handler / dispatcher | `feeCents = RESIDUE_TEST_FEE_CENTS` (:145); fine from `result.fineCents` (:168-171); `FORBIDDEN_RESULT_ARGS` includes `feeCents`,`fineCents` (:24-30). |
| Engine mutation | `food-safety.ts#RESIDUE_TEST_FEE_CENTS:120 = 1_500`, `#RESIDUE_TEST_FINE_CENTS:112 = 30_000`. |
| Scheduler / Night caller | Posting occurs synchronously in the handler. |
| Persisted state / invariants | Fee/fine ledger entries and residueFinePosted marker; cash derived from ledger. |
| Observation / alert | `get_food_safety_status:480` publishes `residueTestFineCents`. |
| Ledger / NAV settlement | Balanced debit/credit postings; `accountBalanceCents` → `computeNav`. |
| Exact source symbols | `food-safety.ts#RESIDUE_TEST_FEE_CENTS#RESIDUE_TEST_FINE_CENTS`; `food-safety-residue-lab.ts#FORBIDDEN_RESULT_ARGS#ignoredResultArgs`. |

## Stage-specific reality

Fee and fine are computed from rules, never caller-supplied; forged `feeCents`/`fineCents` keys are reported in `ignoredArgs`. Integer cent amounts are enforced by `Number.isSafeInteger` on the fine (:169). Buyer/herd standing bands do not gate the screen or override a positive result; no path pays a sale that `residueSaleEligibility` blocks.

## Evidence matrix

| Claim | Source symbol / citation | Evidence class | Gate result |
|---|---|---|---|
| Fee/fine are rule-derived integers | `food-safety.ts:112,120`; handler `:145,168-171` | source-verified | full |
| Caller price keys ignored | `food-safety-residue-lab.ts:24-35` | source-verified | full |
| Standing cannot override screen | sale gates read persisted lot state | source-verified | full |

## Gate assessment

| Exposed | Reachable | Executed | Effective | Observable | Settled | Repeatable |
|---|---|---|---|---|---|---|
| full | full | full | full | full | full | full |

## Findings

- None.

## Stage verdict

Pricing is caller-proof and integer; no standing path mints a pass or discount.

Legend: **source-verified** = direct read of current `src/`; **runtime-probed** = none.

## Renewal (current source, 2026-11-30)

Renewed against current `src/farmbench` on 2026-11-30: this stage is **partially functional** in current source. No High or Critical finding remains open; only Low drift. Post-remediation context: H-1 — `runResidueTest` uses `food-safety.ts#matchingWithdrawalActive` and `#residueTestOutcome`, persisting a fine. Current authoritative symbols: `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE`, `src/farmbench/engine/food-safety.ts#matchingWithdrawalActive`, `src/farmbench/engine/food-safety.ts#residueTestOutcome`. Evidence class: **source-verified** (symbol existence and wiring read directly); no runtime provider or full suite was run. See `findings-and-fixes.md` for the ranked open/resolved set.
