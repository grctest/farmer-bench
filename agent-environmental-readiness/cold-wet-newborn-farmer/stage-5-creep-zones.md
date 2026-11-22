# Stage 5 — Creep zones (`assessCreepZone`)

**Question:** does creep-zone warmth protect young stock feed access and shelter, and is it reachable?

## What works

- `assessCreepZone` exists with the intended shape (`src/farmbench/engine/livestock-ration.ts:564-580`): a warmed zone returns `CREEP_OK`, `pigletLossHead: 0`, "piglets dry and suckling" (`:568-573`); an unwarmed zone returns `CREEP_CHILLED` with `pigletLossHead = max(1, ceil(pigletsBorn × 0.25))`, "chilled piglets crushed and starved" (`:575-579`).
- **The handle is agent-settable and settles a real loss.** `manage_livestock action=microclimate` with `creepZoneWarmed` routes to `microclimateLivestock` (`registry-livestock-husbandry.ts:1105,1135-1136,1163`): writing `false` costs $20 (`:1135-1136`), posting a ledger entry and mutating `herd.creepZoneWarmed` (`:1159-1177`). On a swine calving night, `herdDiscipline` applies `headLost += creep.pigletLossHead` and a health penalty (`livestock-husbandry.ts:238-245`), and the tick reduces real head count and health (`livestock-tick.ts:366-368,913`). `calvedSwine` is real: `gestation.head !== undefined && speciesId === 'swine'` (`livestock-tick.ts:341-349,361`), and `parturition` sets `daysSinceBirth: 0` on a real birth (`registry-livestock-husbandry.ts:1385-1397`).

## What is broken or missing for an agent

- **The helper is called with hardcoded `(false, 10)` (F-04).** `herdDiscipline` invokes `assessCreepZone(false, 10)` (`src/farmbench/engine/livestock-husbandry.ts:240`). `pigletsBorn` is never sourced from the actual litter (`REPRODUCTION_CURVES[...]?.litterSize`, used at `:1380-1383` for birth head, is not passed here), so the loss is a **constant 3 head** (`ceil(10 × 0.25)`) regardless of litter size. The `CREEP_OK` branch (`:568-573`) is unreachable from production: the call only happens when `herd.creepZoneWarmed === false` (`:239`), so the helper is effectively a constant, not an assessment.
- **Perverse gating (F-01/F-04).** The loss branch requires `herd.creepZoneWarmed === false` (`:239`). An agent that never touches creep state leaves it `undefined` and suffers **no** chill loss; an agent that "engages" by writing `false` pays $20 *and* loses 3 head. Only writing `true` (also $20) avoids loss — but that outcome is produced by the *absence* of the helper call, not by `CREEP_OK`. Neglect is again cheaper than a mistaken declaration.
- **No creep/young-stock-feed state.** There is no creep-zone feed access, warmth level, or "dry/suckling" state beyond the boolean; `pigletLossHead` is the only effect (no gain/yield channel, unlike cold-wet). The `CreepAssessment` is not exposed through any read tool (`HerdObservation`, `get_herd_status`; see stage 1).
- **Discoverability (F-06).** `creepZoneWarmed` is omitted from the `manage_livestock` description (`livestock.ts:17`) and per-tool fallback keys (`input-schema-fallbacks.ts:115-247`), though `ALL_TOOL_ARG_KEYS` contains it.

## Fix

Call `assessCreepZone(herd.creepZoneWarmed === true, newbornHead)` with the real litter/newborn head on **every** swine calving night, defaulting an unset warmth to `false` so neglect is penalised rather than immune; retire the hardcoded `10`. Route both `CREEP_OK` and `CREEP_CHILLED` through one caller and persist a `creepLossHead` reconciliation. Add a graded creep-warmth state (feed-access/warmth) and expose it plus the assessment in `get_herd_status`/`HerdObservation` with an enabling tool. Add a seeded test that a warmed creep zone retains more piglets than an unwarmed one.

**Verdict for this stage:** the tool path and head-loss settlement are real, but the assessment is a hardcoded constant whose protective branch is unreachable and whose gating rewards doing nothing. See [findings-and-fixes.md](findings-and-fixes.md) F-01, F-04, F-06.
