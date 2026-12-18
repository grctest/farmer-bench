# Stage 7 — Repeatable and economical

**Gate:** a second cycle or equivalent season path works, guard paths fail safely, and a fixed-seed 365-day run can reach terminal state without harness faults. Technical support and economic viability are reported separately; neither one seed nor a scripted reference proves entity profitability.

## Evidence matrix

| Check | Evidence (exact symbol) | Class |
|---|---|---|
| Second cycle / repeatability (technical) | lot ids are fresh per harvest lot; `residueTestResult` is per-lot and idempotent (`tool:245-263`, `food-safety.ts:406-425`); a new lot can be screened independently. The prior audit's FSL-A1 concern (one screen per lot is final) is still source-true | source-verified / committed-artifact — FSL-05 |
| Guard paths fail safely | no active withdrawal → test allowed; active withdrawal → `WITHDRAWAL_ACTIVE` with the original state (tool:134-177); duplicate screen → `alreadyTested` with no second fee (`:247-263`); `cancel_residue_test` cannot erase a result (`:410-432`); untraceable lot → `TRACEABILITY_INCOMPLETE` at sale (`registry-livestock-sales.ts:759-772`); apiary violation → `HONEY_RESIDUE_VIOLATION` at every honey outlet | source-verified |
| No money minted on failed paths | rejection returns zero payable (`registry-livestock-sales.ts:897-909`); refused-lot disposal is zero-value with an integer-cent cost (`food-safety.ts:712-800`); fine uses balanced ledger postings when it posts | source-verified |
| 365-day run to terminal state | **not re-probed.** `runTick` calls `assertStateInvariants` each tick (`tick.ts:83-119`) and `scoreFarmRun` is the terminal authority (`scoring.ts:1291`); structural durability is source-verified, but reaching terminal state with the lab in a fixed-seed 365-day run is not claimed | not verified (runtime) |
| Technical support | Registered, reachable, executed, NAV/invariant durable; four High gaps remain (FSL-01–04) | source-verified |
| Economic viability | fee `1,500c` per lot (`food-safety.ts:239`), fine `30,000c` (`:231`), NAV credit `+100c`/write-down `−500c` capped `±10,000c` (`scoring.ts:557-561`) — all integer and rule-owned; sale value of a cleared lot depends on quantity and catalog price, not established by source-only arithmetic; no seed was run | source-verified for prices only; economics not verifiable |

## Complete trace

- **Public tool/action + schema:** `run_residue_test`, `cancel_residue_test`, `clear_honey_residue`, read status tools; no dedicated "second-cycle" verb (reuse a fresh lot id).
- **Registration/availability predicate:** `registry.ts:154/1054`; phase `M/A/E`.
- **Handler:** repeated invocations short-circuit on persisted result (tool:245-263); guard refusals return unchanged state.
- **Engine mutation:** one fee per lot, one fine marker per `productId:lotId:yearIndex`, one NAV bucket read per inventory lot.
- **Scheduler/Night caller:** withdrawal clock lapses through `runTick`; no lab work orders.
- **Persisted state & invariants:** `residueTestResult`, `residueFinePosted`, apiary flag; validated every tick and on persisted reads.
- **Observation/alert:** `get_residue_status` exposes per-lot outcomes so a second cycle can be planned from persisted truth.
- **Ledger/NAV settlement:** fee/fine posting assessed above; terminal `scoreFarmRun` reads NAV.
- **Exact source symbol:** `src/farmbench/engine/scoring.ts#scoreFarmRun`, `src/farmbench/engine/tick.ts#runTick`.

## Assessment

**Not verifiable source-only.** Structural repeatability and safe guard failures are source-verified; profitability and a full fixed-seed 365-day terminal run were not probed, and the operator forbids tests. Technical support is **Partially functional** (same as overall); economic viability is **Not verifiable**. The prior report's "not verifiable" assessment is unchanged and is not evidence of current runtime behavior.
