# Findings and fixes — greenhouse seam / protected structures

Ranking: **Critical** = core-loop blocker / corruption / crash / mint; **High** = advertised capability dead or exploitable; **Medium** = partial mechanic, hidden state, friction; **Low** = localized drift.

All findings are **source-verified** from current `src/` (no runtime probe). Active counts: Critical 0 · High 0 · Medium 2 · Low 2.

## Resolved since the stale audit (do not re-report as open)
- The stale "dormant disease/IPM" claim is resolved: `advanceGreenhouseNight` is a live Night caller (`labor-system.ts:698`), settlement disease via `agronomy.ts:1174`, scouting/beneficials via `tools/registry/greenhouse.ts:110-185`.
- **Disposal seam now present — FIXED.** `greenhouse-climate.ts#disableGreenhouseClimate:124` clears the climate seam and protected structure on one field via `clearProtectedStructureSeams`, supporting stage 10 (a field seam is no longer sellable as a structure).
- **Status disease factor upgraded — PARTLY FIXED.** `registry/greenhouse.ts:206+` now reports `greenhouseDiseaseFactorForDay` (weather-blended) rather than the bare optimistic `greenhouseDiseaseFactor`; only the degree-hour/cold-night term still differs from settlement (G2-02 narrowed).

---

## G2-01 (Medium) — `enableGreenhouseClimate` requires a `protectedStructure` prerequisite
**Current:** `engine/greenhouse-climate.ts#enableGreenhouseClimate:90-118` returns `PREREQUISITE` when `field.protectedStructure === undefined` and `ALREADY_CONTAINED` when a climate exists. A bare climate-less field cannot be enabled under the greenhouse label; the prerequisite is not published in the tool description/observation.
**Fix:** publish the prerequisite in the tool description and observation (next enabling tool: install protected cover).
- Positive regression: a covered field enables a climate once; a second enable returns `ALREADY_CONTAINED` with no state change.
- Negative regression: a bare field returns `PREREQUISITE` and takes no energy charge.

## G2-02 (Medium, narrowed) — Two disease factors: status is weather-blended, settlement adds degree-hours
**Current:** `greenhouseDiseaseFactorForDay` (`greenhouse-climate.ts:213-229`) is now the status readout (`registry/greenhouse.ts:206+`), while `greenhouseSettlementDiseaseFactor` (`:246-269`) adds a weather outside-temperature and accumulated degree-hour heat-load term and is the settlement authority (`agronomy.ts:1174`). The bare stored-curve `greenhouseDiseaseFactor:196` remains documented as published. A cold heating night raises settlement pressure without an identical status value.
**Fix:** have status publish `greenhouseSettlementDiseaseFactor` or label both factors explicitly so an agent does not read a lower pressure than settlement applies.
- Positive regression: status disease pressure matches the factor applied to crop quality at harvest.
- Negative regression: a cold heating night raises settlement pressure and observable status pressure together.

## G2-03 (Low) — `repairStructureToolEntries` is a filter alias
**Current:** `machinery-repair.ts:561` is `repairToolEntries.filter(name==='repair_structure')`; registration uses `repairToolEntries` (`tools/registry/machinery.ts:1640`). The structure branch mutates `state.structures` (`machinery-repair.ts:297-395`).
**Fix:** cite `machinery-repair.ts#repairToolEntries` → `repair_structure` in the tool map; label the slice documentation-only.
- Positive regression: one provider-visible repair tool restores protected structures.
- Negative regression: no agent expects a second registered repair tool or double-charges a repair.

## G2-04 (Low) — `manage_greenhouse` is one `field_work` tool with an internal action switch
**Current:** `greenhouseToolEntries` (`registry/greenhouse.ts:38-241`) registers exactly one tool `manage_greenhouse`, `domain: 'field_work'`, dispatching enable/disable/service/climate/scout/beneficials/status. No separate `setGreenhouseClimate`/`scoutGreenhouse` tool names exist.
**Fix:** document the single tool and its action enum; keep scout/beneficials keys provider-visible.
- Positive regression: all actions reachable through one provider-visible tool with one registration.
- Negative regression: no shadow registration of climate helpers as buyable machines exists.
