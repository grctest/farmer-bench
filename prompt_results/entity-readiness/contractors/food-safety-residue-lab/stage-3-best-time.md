# Stage 3: Best time to engage (withdrawal windows)

Re-audited against current `src/` (re-run 3). Persona: seed 1 (source reasoning only), ruleset `standard`, 365-day / 1,460-tick horizon. Evidence: source-verified/source-derived; no runtime probe.

## Complete trace

| Element | Current source state |
|---|---|
| Public tool / action | `run_residue_test` (`testKind`), `get_food_safety_status` (withdrawal clock display). |
| Exported schema | `food-safety-residue-lab.ts:61-74`; withdrawal state is read, not caller-supplied. |
| Registration / availability | Both tools registered once; status tool in `w3-read-tools.ts#get_food_safety_status:402`. |
| Handler / dispatcher | `runResidueTest:103-108` calls `matchingWithdrawalActive(state.livestock, productId, state.clock.ticks, sourceHerdIdsOf(lot))`. |
| Engine mutation | `food-safety.ts#herdWithdrawalActive:54` derives active windows from treatment state and current tick; `residueTestOutcome` uses it (:133). |
| Scheduler / Night caller | Withdrawal days/hours advance on `tick.ts#runTick:80`; observed at `observability.ts:1445`. |
| Persisted state / invariants | Withdrawal state lives in livestock treatment records; validated through the invariant hub. |
| Observation / alert | `w3-read-tools.ts:437` publishes per-herd `withdrawalActive`; `get_food_safety_status:476` publishes apiary withdrawal. |
| Ledger / NAV settlement | A screen during withdrawal can return a positive result and the 30,000¢ fine (H-1 fixed). |
| Exact source symbols | `food-safety.ts#herdWithdrawalActive#matchingWithdrawalActive`; `food-safety-residue-lab.ts#runResidueTest#sourceHerdIdsOf`. |

## Stage-specific reality

`herdWithdrawalActive` is a live clock derived from treatment state and tick, not a notice; the agent can see it through the status tools and the handler files the test at the current tick using that state. The handler does not accept a caller-supplied withdrawal label, so an early test cannot be backdated to a passing day by argument forgery — though the published 18–28 day / 5–7 day / 72–96 hour ranges are engine constants, not exposed as a per-test countdown in the handler data. **source-derived** limit.

## Evidence matrix

| Claim | Source symbol / citation | Evidence class | Gate result |
|---|---|---|---|
| Withdrawal clock is live and observed | `food-safety.ts#herdWithdrawalActive:54`, `observability.ts:1445` | source-verified | full |
| Test uses live withdrawal state, not caller label | `food-safety-residue-lab.ts:103-108,133` | source-verified | full |
| Exact 18–28/5–7/72–96 windows not published per test | handler data `:231-246` | source-verified | partial (no discrete finding; Low) |

## Gate assessment

| Exposed | Reachable | Executed | Effective | Observable | Settled | Repeatable |
|---|---|---|---|---|---|---|
| full | full | full | full | full | full | full |

## Findings

- None raised beyond L-1's documentation mismatch; the withdrawal mechanics are functional.

## Stage verdict

Withdrawal is a live, observable clock consumed by the test; early backdating via caller args is not possible.

Legend: **source-verified** = direct read of current `src/`; **source-derived** = consequence of source, not executed; **runtime-probed** = none.

## Renewal (current source, 2026-11-30)

Renewed against current `src/farmbench` on 2026-11-30: this stage is **partially functional** in current source. No High or Critical finding remains open; only Low drift. Post-remediation context: H-1 — `runResidueTest` uses `food-safety.ts#matchingWithdrawalActive` and `#residueTestOutcome`, persisting a fine. Current authoritative symbols: `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE`, `src/farmbench/engine/food-safety.ts#matchingWithdrawalActive`, `src/farmbench/engine/food-safety.ts#residueTestOutcome`. Evidence class: **source-verified** (symbol existence and wiring read directly); no runtime provider or full suite was run. See `findings-and-fixes.md` for the ranked open/resolved set.
