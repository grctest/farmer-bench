# Stage 2 — Reachable

**Gate:** `availableToolsForState`, active-domain/opening-state prerequisites, phase locks, capacity, inventory, cash, certifications and enabling tools let a correct agent arrive without hidden state or caller-forged values.

## Evidence matrix

| Check | Evidence (exact symbol) | Class |
|---|---|---|
| Tool reachable from opening state | `run_residue_test` has no `available`/`prerequisite` and is not in `LIVESTOCK_ONLY_TOOLS`; admitted by `availableToolsForState` (`registry.ts:1054-1078`) in M/A/E | source-verified |
| Requires a real lot, not a caller label | handler finds `state.inventory` by `lotId` and returns `UNKNOWN_LOT` if absent (`tool:221-224`); `productId` from the lot, caller `productId` echoed as ignored (`:233-239`) | source-verified |
| Product must be residue-tested | `residueTestRequired(lot.productId)` gate (`tool:226-232` → `food-safety.ts:47-51`), static product set + `processed_*`; caller cannot opt a product out | source-verified |
| Withdrawal / quarantine preconditions are state | `residueLabGate` (`tool:49-177`) reads `saleGateForHerd`, `quarantineUntilDay`, `lotGradeHoldQuarantineBlock`, `lotWithdrawalClock` — no caller booleans; returns `WITHDRAWAL_ACTIVE`/`QUARANTINE_BLOCK`/lot block with `daysRemaining` and enabling tool | source-verified |
| Best time to engage is observable | `get_food_safety_status` publishes per-herd `withdrawal.active`, `ticksRemaining`, `blockingTreatmentId`, treatment rows and apiary block (`w3-read-tools.ts:428-482`); `get_residue_status` publishes per-lot outcome (`quotes.ts:847-867`) | source-verified |
| Integer clock arithmetic | `ANTIBIOTIC_WITHDRAWAL_DAYS` = injectable 18–28 d, medicated feed 5–7 d, milk discard 72–96 h (`calibrated-livestock.ts:623-629`); `withdrawalTicksRemaining = max(0, started+withdrawal-currentTick)` (`livestock-health.ts:176-183`); `herdWithdrawalActive` uses the same (`food-safety.ts:59-67`) | source-verified |
| No invented lab capacity / labour dependency | no work-order creation, crew hours, machine or cash-minimum precondition in the three handlers; fee is a flat `1,500c` | source-verified |
| No caller-forged economics | `FORBIDDEN_RESULT_ARGS` ignored (tool:29-41); fee is constant (`:281`); fine from `residueTestOutcome` result (`:304-307`) | source-verified |

## Complete trace

- **Public tool/action + schema:** `run_residue_test` requires `lotId` + `testKind`; `sampleId`/`productId` optional and harmless; `cancel_residue_test` requires `lotId`; `clear_honey_residue` requires `colonyId`.
- **Registration/availability predicate:** `registry.ts:154` / `registry.ts:1054`; phase `M/A/E`; no domain seam required; read discovery tools are phase `*`.
- **Handler:** `residueLabGate` (tool:49), `runResidueTest` (tool:207) — refusal returns original state with a specific enabling tool.
- **Engine mutation:** only after all preconditions pass: persist result + post fee (tool:282-303).
- **Scheduler/Night caller:** not applicable (synchronous lab purchase); withdrawal clock advances through `runTick` (`tick.ts:83-119`) because treatments are tick-stamped.
- **Persisted state & invariants:** `lot.residueTestResult`, apiary colony flag; validated on every tick (`tick.ts:117` → `invariants.ts`).
- **Observation/alert:** `get_food_safety_status`, `get_residue_status`, herd withdrawal detail in `buildObservation` (`observe.ts:1499-1558`).
- **Ledger/NAV settlement:** fee posted at call time; fine posted at call time (subject to FSL-01).
- **Exact source symbol:** `src/farmbench/tools/registry/food-safety-residue-lab.ts#residueLabGate`.

## Assessment

**Pass.** A correct agent can reach the service from the opening state, see withdrawal windows and the fee/fine before committing, and cannot forge the result, fee, fine or test timing through arguments. Note: the early-withdrawal refusal is correct (an early test cannot be backdated), but it is also why the advertised antibiotic screen can never go positive (FSL-04).
