# Stage 4 — Drench decisions (herd-work day)

**Stage verdict:** Partially functional.

**Scope:** `manage_herd_work action=drench` with `sessionId`, `product`/`product_id`, optional `fecEpg`/`daysSinceFec`; derived FEC fallback, caller overrides, `drenchEfficacy`, compounding resistance, `recordTreatment`, withdrawal ticks, product gates and session completion.

## Evidence chain

| Link | Current symbol / entry | Evidence | Notes |
|---|---|---|---|
| Registry + phase | `src/farmbench/tools/registry/herd-work.ts#herdWorkToolEntries` | source-verified | M/A/E. |
| Provider schema / aliases | `src/farmbench/tools/registry/herd-work.ts` (40–48,148), `src/farmbench/tools/input-schema-fallbacks.ts` (`product_id`, `fecEpg`) | source-verified | Herd-derived FEC default. |
| Dispatcher validation | `src/farmbench/runner/dispatcher.ts#invokeTool` | source-verified | Routes to `runDrenchDecision`. |
| Handler | `src/farmbench/tools/registry/herd-work.ts` | source-verified | Resolves product/FEC args. |
| Engine mutation | `src/farmbench/engine/herd-work.ts#runDrenchDecision` (311–340+), `src/farmbench/engine/livestock-husbandry.ts#drenchEfficacy`, `#TREATMENT_PRODUCT_RULES` (674), `src/farmbench/engine/livestock-health.ts#recordTreatment` | source-verified | Known products species-checked. |
| Scheduler / Night caller | `src/farmbench/engine/herd-work.ts#herdWorkCompletionGate` (327–328) | source-verified | Due-day + capacity gate. |
| Persisted state / invariants | `src/farmbench/engine/state/invariants-extra.ts`, `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | source-verified | Treatment/session ids unique. |
| Observation | `src/farmbench/tools/registry/foundation.ts` (drench resistance/last product) | source-verified | Resistance read. |
| Ledger / NAV / scoring | `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate`, `src/farmbench/engine/ledger.ts#postLedgerEntry` | source-verified | Withdrawal blocks sale. |

## Positive path

`runDrenchDecision` derives FEC/herd state by default, rotates the wormer against `lastDrenchProduct`, computes `drenchEfficacy`, compounds `drenchResistance`, records a treatment with `sessionId` and withdrawal ticks, and returns `product`/`rotated`/`efficacy`/`resistanceRisk`/`withdrawalTicks`; a known product on an unlisted species is rejected `PRODUCT_SPECIES_MISMATCH` (herd-work.ts:333–338).

## Negative / guard path

`runDrenchDecision` validates only that `product.length > 0` and checks `TREATMENT_PRODUCT_RULES` when a rule exists; an unrecognized product string passes with no rule, so any arbitrary product can be recorded for any species with a default withdrawal. A caller-supplied `fecEpg` override is used as a label but is exposed in the result.

## Findings

- HW-02 (Low): unknown drench product accepted for any species — [findings-and-fixes.md](findings-and-fixes.md).
