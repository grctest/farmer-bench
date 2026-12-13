# Stage 12 - Unsellable and failed output

## Verdict

**Partially functional.** The severe-moisture gate, mycotoxin/sample risk, IP off-type and failed-lot discount, contract fallback and once-only settlement are real, and a rejected lot cannot become cash. Two Low seams: the harvest-mint cleanout gate is unwired (CG-04), and the legacy `waterStressFactor` remains advisory despite the post-remediation note treating the stress helper as resolved (CG-05).

## Evidence matrix

| Gate | Evidence | Exact symbol | Class |
|---|---|---|---|
| Severe moisture | Above 22% corn moisture every outlet returns `ELEVATOR_REJECTED` with `manage_storage`/`dry_batch`; state untouched | `src/farmbench/engine/elevator.ts#assertLotSaleable` | source-verified |
| Sample / mycotoxin | Mycotoxin risk pushes a lot toward sample grade; grade then prices through the multiplier | `mycotoxinRiskIndex` -> `bin-entry.ts`, `gradeMultiplier` | source-verified |
| IP failure | Off-type above tolerance or failed gates lose the premium and apply the failed-lot discount; the programme can be cancelled | `specialtyIdentityGates`, `identityPreservedSettlementCents` | source-verified |
| **Cleanout seam** | `grainPathCleanoutMetFor` is never called; the harvest mint only honours a caller-provided `grainPathCleanoutMet === false`, which no caller sets. Cleanout evidence is derived in the specialty settlement readout instead. | `src/farmbench/engine/harvest.ts#grainPathCleanoutMetFor` (line 783), comment at 899, `src/farmbench/tools/registry/markets-specialty.ts` (lines 313-344) | source-verified (CG-04) |
| Contract fallback | Without an open contract the crop settles at `CONTRACT_FALLBACK_FACTOR = 0.8`; `contractSettlementMode` selects contract vs fallback | `src/farmbench/engine/crop-completion-harvest.ts` (lines 737-743), `specialty-contracts.ts#contractSettlementMode` | source-verified |
| Drying/reconditioning | A wet lot can be dried in storage and re-offered; the severe gate names that path | `manage_storage` (`dry_batch`), `estimateDrying` | source-verified |
| Feed/manure diversion | Crop handling classes and organic byproduct paths exist for non-elevator uses; no cash mint | `handlingClass` at the mint, manure/byproduct systems | source-verified |
| No double sale | Lots are consumed/decremented on sale and invariants validate inventory; a repeated sale sees reduced stock | `sellFish`-style lot consumption in grain sale, `assertStateInvariants` | source-verified |
| Residue/traceability holds | Food-safety lot holds and residue tests block sale where applicable | `src/farmbench/engine/food-safety.ts#residueTestOutcome` | source-verified |
| **Legacy helper** | `waterStressFactor` is exported but explicitly advisory; the live water effect is `etDeficitYieldFactor`. The authority map documents this, while the prompt's note says the stress-helper finding is resolved because diagnostics are published. | `src/farmbench/engine/yield.ts#waterStressFactor`, `src/farmbench/validity/authority-map.ts` (line 140) | source-verified (CG-05) |

## Trace

A failed corn lot has three real exits: dry and re-offer, sell at a lower grade, or settle without a contract at 0.8 of the contract value. The hard stop is the severe-moisture rejection, and it is non-destructive (state unchanged, enabling tool named). IP failure is priced, not fatal: the lot settles at commodity value with the failed-lot discount. The two Low seams are bookkeeping about where cleanout evidence and water-stress diagnostics are sourced, not cash mints.

## Findings

- **CG-04 (Low)** - `grainPathCleanoutMetFor` is unwired at the harvest mint.
- **CG-05 (Low)** - `waterStressFactor` remains advisory-only; documentation, not the Ky effect, is the drift.
