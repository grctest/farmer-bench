# Stage 7 — Repair and parts

Persona: seed `farmer-bench-audit-ftw-37`, `standard`, opening `standard`, 365 days / 1460 ticks. Runtime not re-probed.

## Evidence matrix

| Claim | Class | Symbol / location | Gate |
|---|---|---|---|
| `repair_structure` exposed once, provider-visible | source-verified | `tools/registry/machinery-repair.ts#repairToolEntries:29`, entry `:297-395`; single `name:` match in registry | Exposed — PASS |
| Schema admits `structureId`/`structure_id`, `conditionGain` | source-verified | `input-schema-fallbacks.json#repair_structure` | Exposed — PASS |
| Repair cost is state-derived from resale value | source-verified | `machinery-repair.ts:340-343` `resaleValueCents × gain / 100` | Effective — PASS |
| Repair restores condition and resale from full basis | source-verified | `machinery-repair.ts:347-369` | Effective — PASS |
| Storm damage cleared only at condition 100 | source-verified | `machinery-repair.ts:361-365` | Effective — PARTIAL |
| Partial repair **drops** `floodProtected` | source-verified | `machinery-repair.ts:366-368` | Effective — FAIL |
| No delay/time or parts gate for structure repair | source-verified | compare `repair_machine` downtime `machinery-repair.ts:170-176`, `:220` | Effective — FAIL |
| Second claim at full condition rejected without mint | source-verified | `STRUCTURE_AT_FULL_CONDITION` `machinery-repair.ts:333-339` | Effective — PASS |
| Alternate `manage_livestock waterAction:'repair'` sets condition 100 at caller price | source-verified | `registry-livestock.ts:1203-1241` | Effective — FAIL |
| Ledger posts cost once | source-verified | `machinery-repair.ts:370-387` (`applyEffects` balanced) | Settled — PASS |

## Full trace

- **Public tool/action + exact schema.** `repair_structure` (`domain: machinery`, `action: repair_structure`, `phase: M/A/E`), keys `structureId`/`structure_id`, `conditionGain` (default 20). `manage_livestock action:'water', mode/waterAction:'repair', costCents`.
- **Registration / availability predicate.** `repairToolEntries` spread into `machineryToolEntries` (`registry/machinery.ts:635`) and `TOOL_REGISTRY` (`registry.ts:380`); no placeholder/duplicate. Note: the prompt's `repairStructureToolEntries` symbol does not exist — the live symbol is `repairToolEntries`.
- **Handler.** `machinery-repair.ts:306-394`: resolves structure, validates gain, clamps condition to 100, recomputes `fullResaleValueCents` fallback, posts ledger.
- **Engine mutation.** `structures[index] = {...structure, condition, resaleValueCents, fullResaleValueCents, stormDamagePct?, floodProtected?}` (`:353-369`).
- **Scheduler / Night caller.** None — synchronous; contrast `repair_machine` which stamps `readyTick` and is completed by `completeReadyRepairs` (`machinery-system.ts:155`, `:505-532`).
- **Persisted state + invariants.** Condition bounds in `invariants-extra.ts:664`; `applyEffects` revalidates ledger (`engine/effects.ts`).
- **Observation / alert.** `STRUCTURE_STORM_DAMAGE` notice names `repair_structure`; `get_machinery_status`/`get_observation` expose condition through structure reads.
- **Ledger / NAV settlement.** One balanced `repairs` debit / `cash` credit; NAV `structureNavBasisCents`+write-down reflects restored condition.
- **Evidence class.** `source-verified`.

## Stage verdict

**Partially functional.** The advertised `repairStructureToolEntries` provider-visible repair exists under another name and settles cash once, but it has no delay or parts requirement, loses flood protection on partial repair, and is bypassed economically by a cheaper caller-priced watering repair (`FTW-02`, `FTW-09`).
