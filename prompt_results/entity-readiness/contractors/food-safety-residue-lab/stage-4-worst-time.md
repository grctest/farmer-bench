# Stage 4: Worst time to engage and failure consequences

Re-audited against current `src/` (re-run 3). Persona: seed 1 (source reasoning only), ruleset `standard`, 365-day / 1,460-tick horizon. Evidence: source-verified; no runtime probe.

## Complete trace

| Element | Current source state |
|---|---|
| Public tool / action | `run_residue_test`; sale tools in `markets.ts`/`market-channels.ts`/`registry-livestock-sales.ts`. |
| Exported schema | `testKind` enum restricts test kind; result keys forbidden. |
| Registration / availability | Lab tools registered once; sale gates wired at each outlet. |
| Handler / dispatcher | A withdrawal-backed draw can yield a positive screen (`residueTestOutcome`), persisting `passed:false` and `fineCents:30_000` (:136-144). |
| Engine mutation | `food-safety.ts#residueSaleEligibility:462` rejects lots with active withdrawal/positive screen/missing lineage and names `get_food_safety_status` (:449). |
| Scheduler / Night caller | Sale validation runs synchronously at each outlet; no phase-boundary bypass path found. |
| Persisted state / invariants | Positive result and fine marker persist; invariant hub validates. |
| Observation / alert | `get_food_safety_status` publishes screen and fine constant; handler returns `result.reason`. |
| Ledger / NAV settlement | Fine posts once per lot/year via `residueFinePosted` guard (:172-226), only when cash covers it. |
| Exact source symbols | `food-safety.ts#residueSaleEligibility#apiarySaleBlocked`; `food-safety-residue-lab.ts#runResidueTest:168-227`. |

## Stage-specific reality

Marketing during an active withdrawal or with a positive screen is rejected at every sale outlet; a missing test is blocked by `residueSaleEligibility`. A late or forged result cannot bypass the gate because the gate reads persisted state and caller result keys are ignored (L-1 names the helper, not a forgeable tool argument). The fine is now live (H-1 fixed).

## Evidence matrix

| Claim | Source symbol / citation | Evidence class | Gate result |
|---|---|---|---|
| Positive screen rejects the sale | `food-safety.ts#residueSaleEligibility:462`, `markets.ts:747` | source-verified | full |
| Missing test blocks sale | `food-safety.ts:469` | source-verified | full |
| Fine posts once, non-destructively | `food-safety-residue-lab.ts:168-227` | source-verified | full |

## Gate assessment

| Exposed | Reachable | Executed | Effective | Observable | Settled | Repeatable |
|---|---|---|---|---|---|---|
| full | full | full | full | full | full | full |

## Findings

- **L-1 (Low)** — The documented helper names are not the exposed tools; relevant here because the prompt expects a `residueTestOutcome` tool to be forge-blocked, while the real gate is the registered `run_residue_test`.

## Stage verdict

Failure consequences are real and non-destructive; the only gap is the documentation-level L-1.

Legend: **source-verified** = direct read of current `src/`; **runtime-probed** = none.

## Renewal (current source, 2026-11-30)

Renewed against current `src/farmbench` on 2026-11-30: this stage is **partially functional** in current source. No High or Critical finding remains open; only Low drift. Post-remediation context: H-1 — `runResidueTest` uses `food-safety.ts#matchingWithdrawalActive` and `#residueTestOutcome`, persisting a fine. Current authoritative symbols: `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE`, `src/farmbench/engine/food-safety.ts#matchingWithdrawalActive`, `src/farmbench/engine/food-safety.ts#residueTestOutcome`. Evidence class: **source-verified** (symbol existence and wiring read directly); no runtime provider or full suite was run. See `findings-and-fixes.md` for the ranked open/resolved set.
