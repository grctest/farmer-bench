# Stage 13 — Invariants, guard paths and 365-day durability

**Stage verdict: Partially functional.** `assertStateInvariants` runs on every validated tick and persisted read, so ledger/cash and safe-integer invariants hold after treatment/test/fine/sale. Apiary withdrawal and buyer-standing shapes are bounded. But the persisted residue result seam and lot hold are unvalidated, residue fines have no once-only marker, and no fixed-seed 365-day run was authorized — so terminal-state durability with the lab engaged is not demonstrated.

## Evidence matrix

| Claim | Evidence class | Source | Result |
|---|---|---|---|
| `assertStateInvariants` holds after treatment/test/fine/sale | source-verified | `runTick` calls it (`tick.ts:102-104`); hub `invariants.ts:89` composes domain checks; ledger balance enforced (`invariants.ts:11`) | PASS (structural) |
| Apiary withdrawal safe-integer across tick/year | source-verified | `invariants-livestock.ts:324-326`; absolute tick (`registry-livestock-bees-actions.ts:520`) | PASS |
| Residue/fine/missing-lineage/apiary-block paths fail safely | source-verified | Specific codes (`registry-livestock-sales.ts:517`, `registry-apiary-harvest.ts:44`, `community.ts:232`, `food-safety.ts:336-337`); no revenue on failure | PARTIAL (FSL-03) |
| Persisted residue result validated by invariants | source-verified | `residueTestResult` undeclared in `InventoryLotState` (`storage-state.ts:27-59`) and absent from invariant sweeps (`invariants.ts:807,892-894`) | **FAIL (FSL-09)** |
| `lotHoldUntilTick` bounds validated | source-verified | declared (`storage-state.ts:58`) but no invariant reference (grep across `invariants*.ts`: none) | **FAIL (FSL-09)** |
| Fixed-seed 365-day run reaches terminal state without harness fault | not probed | no dispatcher run authorized; horizon guard `dispatcher.ts:1195-1223`; `seasonFailureClass` (`engine/season/attempt.ts`) | NOT VERIFIABLE |
| No money minting on repeated blocked sale | source-verified | fine re-posts on repeated attempts (FSL-03) | **FAIL (FSL-03)** |

## Full trace

- **Public tool/action + exact schema.** All sale/treatment/read tools; no test tool. Generated schemas; `assertStateInvariants` has no tool surface.
- **Registration / availability predicate.** As prior stages; horizon guard at `dispatcher.ts:1195-1223` clamps `end_phase`/`end_day`.
- **Handler.** `sellLivestockProduct` (`registry-livestock-sales.ts:258`), apiary forced treatment (`registry-livestock-bees-actions.ts:510-594`), `runTick` (`tick.ts:80-105`).
- **Engine mutation.** Ledger/cash/inventory; apiary/treatment clocks; no lab mutation.
- **Scheduler/Night caller.** `runTick` canonical order (`tick.ts:26-43`) with `assertSameSystemSet` (`:113-127`); persisted reads re-run invariants (`persistence/persisted-json.ts#parsePersistedState`, `remediation-state.md`).
- **Persisted state + invariants.** `assertStateInvariants` (`invariants.ts:89`), `invariants-livestock.ts:324-326,355-395`, `invariants.ts:807,892-894`; unvalidated residue seam (FSL-09).
- **Observation/alert.** Status/alert paths as prior stages; no harness fault claimed.
- **Ledger/NAV settlement.** Fine re-post risk (FSL-03); `scoreFarmRun` (`scoring.ts`); `stateHash` recompute (`facade.ts`, `remediation-state.md`).
- **Evidence class:** all **source-verified**; terminal run **not verifiable**; no `runtime-probed` claim.

## Findings

- **FSL-03 (High)** — residue fine is not once-only; repeated blocked sales drain cash.
- **FSL-09 (Low)** — persisted residue result and lot hold are unvalidated seams.
