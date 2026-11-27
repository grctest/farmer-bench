# Stage 7 — Repair and parts

Verdict: **Partially functional.** A real repair handler restores condition, clears storm damage only at full condition and posts cash once, but its exported schema cannot express `structureId`/`conditionGain`, so a schema-conformant provider cannot reach it. Parts are not modeled for structures.

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| `repair_structure` registered once, domain `machinery`, order 46.5, phase M/A/E | `src/farmbench/tools/registry/machinery-repair.ts:297-306` | source-verified |
| Handler requires existing structure and positive `conditionGain` (default 20) | `machinery-repair.ts:308-327` | source-verified |
| Second claim at full condition returns `STRUCTURE_AT_FULL_CONDITION` | `machinery-repair.ts:328-339` | source-verified |
| Cost = max(1, resaleValue × gain/100); ledger posted once; cash debited | `machinery-repair.ts:340-392` | source-verified |
| stormDamagePct cleared only when repairedCondition ≥ 100 | `machinery-repair.ts:361-365` | source-verified |
| Exported schema omits `structureId`, `structure_id`, `conditionGain` | `src/farmbench/tools/input-schema-fallbacks.ts:422-571,574-590`; dispatch validation is open (`registry.ts:220-240`) | source-verified |
| Damaged cellar is observable and names `repair_structure` | `src/farmbench/engine/infrastructure-assets.ts:422`; `tools/registry/infrastructure.ts:243` | source-verified |
| Repair cost for an auto-created `ROOT-STORE-n` is the 1-cent floor (resale 0) | `tools/registry/storage.ts:110`; `machinery-repair.ts:340-343` | source-verified |

## Full trace

- **Public tool / action + exact schema.** `repair_structure` (`machinery-repair.ts:300`, action `repair_structure`, domain `machinery`). Handler reads `structureId`/`structure_id` (`:308-309`) and `conditionGain` (`:320`); neither key is in `COMMON_TOOL_ARG_KEYS`/`ALL_TOOL_ARG_KEYS` nor in `TOOL_ARG_ALIASES` (`src/farmbench/tools/registry-types.ts:206-269`).
- **Registration / availability predicate.** `TOOL_REGISTRY` (`registry.ts:380`); `availableToolsForState` (`:498-517`) applies phase only — no state predicate, so a damaged cellar can reach repair.
- **Handler.** Repaired condition clamped to 100; `gainApplied = repaired - current`; cost from `resaleValueCents` and gain; `fullResaleValueCents` preserved; resale restored proportionally; storm damage cleared only at full condition (`:328-369`).
- **Engine mutation.** `state.structures[index]` updated; `applyEffects` posts `repairs` debit / `cash` credit once (`:370-392`).
- **Scheduler / Night caller.** None — interactive synchronous mutation.
- **Persisted state + invariants.** `StructureState.condition`, `resaleValueCents`, `fullResaleValueCents`, `stormDamagePct` (`engine/state/storage-state.ts:9-24` plus augmentation `engine/storage-logistics.ts:21-27`); condition bounded in `invariants-extra.ts:664`.
- **Observation / alert.** `get_structure_status` reports condition and `enablingTool:'repair_structure'`; storm notice names `repair_structure` (`infrastructure-assets.ts:422`).
- **Ledger / NAV settlement.** One balanced ledger entry; NAV uses restored basis/write-down (`engine/scoring.ts:259-281`).
- **Exact source symbols.** `tools/registry/machinery-repair.ts#repairStructureToolEntries` (array at `:297`), `#repair_structure` handler; `tools/input-schema-fallbacks.ts#COMMON_TOOL_ARG_KEYS`; `tools/registry-types.ts#TOOL_ARG_ALIASES`; `engine/state/storage-state.ts#StructureState`; `engine/scoring.ts#structureWriteDownCents`.

## Gaps

- **RSC-13 (High):** schema gap makes the only repair path unreachable for a schema-conformant provider (empty `structureId` → `UNKNOWN_STRUCTURE`). Fix: add `structureId`, `structure_id`, `conditionGain` to the generated key inventory or hand-write `inputSchema` on the entry.
- **RSC-03 (High) residual:** auto-created cellars have `resaleValueCents: 0`, so repair costs 1 cent regardless of damage — economically exploitable.
