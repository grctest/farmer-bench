# Stage 7 — Daily chores (`walk_guardian_dogs`)

The paid walk chore exists and mutates a persisted freshness stamp that the predation risk product reads, but it lives in `SPECIES_CHORES`/`perform_species_chore` — not `CARE_TASK_SPECS` as the prompt expected — and the chore id is omitted from the provider-facing closed schema.

## Evidence matrix

| Gate | Result | Evidence class |
|---|---|---|
| Exposed | `perform_species_chore` registered once (`registry/species-husbandry.ts:38`); `walk_guardian_dogs` published in `SPECIES_CHORES` (`species-husbandry.ts:128-134`). **Not in `CARE_TASK_SPECS`** (`care.ts:48-117`). | [S] |
| Reachable | Requires a `working_dog` herd (`detailKindFor` at `:164`) and 800¢ cash; `register_species_detail` enables the seam. | [S] |
| Executed | Handler posts a `labor` debit / `cash` credit of 800¢ and stamps walk + refreshes any installed guardian control. | [S] |
| Effective | Stamps `guardianWalkYearIndex/Day` and `speciesDetail.lastGuardianWalk*`; `guardianWalkReduction` consumes the stamp. **Reduction applies only to the walked dog herd, not to guarded herds.** | [S] |
| Observable + recoverable | `speciesChoreAlerts` publishes due work with `register_species_detail` hint; `get_species_status` reports stamps. | [S] |
| Settled + durable | `labor` debit / `cash` credit once per performed chore; stamp survives ticks within its 30-day freshness window. | [S] |
| Repeatable + economical | Repeatable every 7 days; no work-order binding, so no labour capacity gate — hired labour is only a cost input here. | [S] |

## Full trace

- **Public tool / action + exact schema.** `perform_species_chore {herdId|herd_id, choreId|chore}`; description advertises `walk_guardian_dogs`. Generated closed `inputSchema` keys come from `fallbackArgKeysFor` (`input-schema-fallbacks.ts:574-590`) = `['action'] + COMMON_TOOL_ARG_KEYS`, which contain `action`, `herdId`, `speciesId`, `head` but **not `choreId` or `chore`** (`:422-571`). Dispatch-only `validationSchemaFor(domain, closed=false)` (`registry.ts:221-240`) tolerates extra keys, so a caller that sends `choreId` anyway passes validation; a schema-conformant provider cannot express it.
- **Registration / availability predicate.** `speciesHusbandryToolEntries` at order 94.6–94.8; no `available` predicate and not in `LIVESTOCK_ONLY_TOOLS`, so offered broadly.
- **Handler.** `performSpeciesChore` (`species-husbandry.ts:169-342`); chore lookup `:175`, species gate `:182-185`, cash gate `:187-189`, walk branch `:263-296`, ledger post `:312-328`.
- **Engine mutation.** Walk branch sets `lastGuardianWalkYearIndex/Day` on `speciesDetail` (`:264-265`) and `guardianWalkYearIndex/Day` on `herd.predation` (`:289-290`), and refreshes any `guardian_dog` control to `conditionPct: 100` (`:269-278`).
- **Scheduler / Night caller.** `advanceSpeciesChoresNight` (`species-husbandry.ts:435-509`) emits missed-chore notices, called from `labor-system.ts:605`. `guardianWalkReduction` consumed by `predationRisk` (`predation.ts:305`) and `predationRiskView` (`:352-357`).
- **Persisted state + invariants.** `SpeciesDetailState.lastGuardianWalk*`, `HerdPredationState.guardianWalk*`. `assertPredationState` (`invariants-livestock.ts:180`) validates controls/events but not the walk stamp; no invariant ties the stamp to a living dog.
- **Observation / alert.** `speciesChoreAlerts` (`:373-410`) and `get_species_status` (`registry/species-husbandry.ts:60-83`).
- **Ledger / NAV settlement.** Balanced 800¢ labor/cash posting at `:312-328`.
- **Exact source symbols.** `care.ts:19-31,48-117` (no walk); `species-husbandry.ts:92-135,169,263-296,349-370,373-410,435-509`; `predation.ts:298-306`; `registry/species-husbandry.ts:16-83`; `input-schema-fallbacks.ts:422-571,574`; `registry.ts:221-256`; `labor-system.ts:605`.
- **Evidence class.** [S]. Runtime not re-probed.

## Findings

GD-01 (effect confined to walked herd), GD-03 (no health/head gate), GD-05 (schema omits `choreId`), GD-07 (`CARE_TASK_SPECS` locus drift). See `findings-and-fixes.md`.
