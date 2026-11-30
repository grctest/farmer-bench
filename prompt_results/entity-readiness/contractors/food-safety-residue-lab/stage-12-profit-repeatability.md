# Stage 12: Profit and repeatability

Re-audited against current `src/` (re-run 3). Persona: seed 1 (source reasoning only), ruleset `standard`, 365-day / 1,460-tick horizon. Evidence: source-verified/source-derived; no runtime probe.

## Complete trace

| Element | Current source state |
|---|---|
| Public tool / action | `run_residue_test`, sale tools. |
| Exported schema | No caller-set economics. |
| Registration / availability | Registered once; idempotent by lot. |
| Handler / dispatcher | First screen charges 1,500¢; a positive screen may add a 30,000¢ fine; replay charges 0. |
| Engine mutation | Lot result and fine marker persist; a treated-animal case draws from live withdrawal state. |
| Scheduler / Night caller | `runTick` advances withdrawal; year key resets fine idempotency per year. |
| Persisted state / invariants | Residue memory and fine markers survive ticks; invariant hub validates. |
| Observation / alert | `get_food_safety_status` discloses withdrawal, block and fine constant. |
| Ledger / NAV settlement | Fee/fine post once; a passing sale posts receivables via the settled lot price. |
| Exact source symbols | `food-safety.ts#RESIDUE_TEST_FEE_CENTS#RESIDUE_TEST_FINE_CENTS`; `food-safety-residue-lab.ts#runResidueTest`. |

## Stage-specific reality

Technical support is present: a second cycle respects residual withdrawal memory because the same herd/lot state is re-read, and lot lineage is freshly checked at each sale. Economically, a fixed-seed season A/B (screen cost + fine risk vs a gate-passing sale, including a treated-animal case) was not run. Source-derived arithmetic proves the fee/fine magnitudes are integers and single-posted, but cannot establish entity profitability. Technical support and economics are therefore reported separately.

## Evidence matrix

| Claim | Source symbol / citation | Evidence class | Gate result |
|---|---|---|---|
| Second cycle re-reads withdrawal/lineage | `food-safety-residue-lab.ts:103-135` | source-verified | full |
| Fee/fine are single-posted integers | `:145-227` | source-verified | full |
| Profitability not established | no dispatcher probe run | source-derived / not verifiable | partial |

## Gate assessment

| Exposed | Reachable | Executed | Effective | Observable | Settled | Repeatable |
|---|---|---|---|---|---|---|
| full | full | full | full | full | full | full |

## Findings

- None (economic value explicitly **Not verifiable** rather than a defect).

## Stage verdict

Technical repeatability holds; economic viability requires a fixed-seed season probe and is not claimed.

Legend: **source-verified** = direct read of current `src/`; **source-derived** = consequence of source, not executed; **runtime-probed** = none.

## Renewal (current source, 2026-11-30)

Renewed against current `src/farmbench` on 2026-11-30: this stage is **partially functional** in current source. No High or Critical finding remains open; only Low drift. Post-remediation context: H-1 — `runResidueTest` uses `food-safety.ts#matchingWithdrawalActive` and `#residueTestOutcome`, persisting a fine. Current authoritative symbols: `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE`, `src/farmbench/engine/food-safety.ts#matchingWithdrawalActive`, `src/farmbench/engine/food-safety.ts#residueTestOutcome`. Evidence class: **source-verified** (symbol existence and wiring read directly); no runtime provider or full suite was run. See `findings-and-fixes.md` for the ranked open/resolved set.
