# Findings and fixes — greenhouse seam / protected structures (current-source re-run, 2026-11-28)

Ranking: **Critical** = core-loop blocker / corruption / crash / money mint; **High** = advertised capability dead or exploitable; **Medium** = partial mechanic, hidden state, friction; **Low** = localized drift.

All statuses re-derived from current `src/`. Open counts: Critical 0 · High 0 · Medium 2 · Low 2.

## Resolved before this re-run (do not re-report as open)
- Dormant disease/IPM seam — resolved: `advanceGreenhouseNight` is a live Night caller (`labor-system.ts:698`), settlement disease via `agronomy.ts:1156`, scouting/beneficials via `tools/registry/greenhouse.ts:110-185`.
- Disposal seam — fixed: `greenhouse-climate.ts#disableGreenhouseClimate:128` clears the seam and protected structure via `clearProtectedStructureSeams` (`protected-cultivation.ts:172`).
- Status disease factor — partly upgraded: `registry/greenhouse.ts:206` reports `greenhouseDiseaseFactorForDay` rather than the bare stored factor; only the degree-hour/cold-night term still differs (G2-02 narrowed).

---

## G2-01 (Medium) — `enableGreenhouseClimate` requires a `protectedStructure` prerequisite
- **Current:** `engine/greenhouse-climate.ts#enableGreenhouseClimate:90-118` returns `PREREQUISITE` when `field.protectedStructure === undefined` (`:97-99`) and `ALREADY_CONTAINED` when a climate exists (`:100-102`). A bare climate-less field cannot be enabled under the greenhouse label; the prerequisite is not published in the tool description (`registry/greenhouse.ts:46-47`) or status. **source-verified.**
- **Fix (exact symbols):** Publish the prerequisite in `registry/greenhouse.ts#greenhouseToolEntries` description and in the `status` action's `nextTool` (`:214-223`) as "install protected cover"; no engine change needed.
- **Positive regression:** A covered field enables a climate once; a second enable returns `ALREADY_CONTAINED` with no state change.
- **Negative regression:** A bare field returns `PREREQUISITE` and takes no energy charge.

## G2-02 (Medium, narrowed) — Two disease factors: status weather-blended, settlement degree-hour-adjusted
- **Current:** `greenhouseDiseaseFactorForDay:215-229` is the status readout (`registry/greenhouse.ts:206-213`); `greenhouseSettlementDiseaseFactor:246-269` adds an outside-temperature and accumulated degree-hour term and is the settlement authority (`agronomy.ts:1156`). The bare stored `greenhouseDiseaseFactor:196` remains documented as published. A cold heating night raises settlement pressure without an identical status value. **source-verified.**
- **Fix (exact symbols):** Have `registry/greenhouse.ts#manage_greenhouse status` publish `greenhouseSettlementDiseaseFactor` alongside `greenhouseDiseaseFactorForDay`, or label both factors explicitly in the payload so an agent does not read a lower pressure than settlement applies.
- **Positive regression:** Status disease pressure matches the factor applied to crop quality at harvest.
- **Negative regression:** A cold heating night raises settlement pressure and observable status pressure together.

## G2-03 (Low) — `repairStructureToolEntries` is a filter alias
- **Current:** `machinery-repair.ts#repairStructureToolEntries:572` is `repairToolEntries.filter(name === 'repair_structure')`; registration uses `repairToolEntries` (`registry/machinery.ts:1547`). The structure branch mutates `state.structures`. **source-verified.**
- **Fix (exact symbols):** Cite `machinery-repair.ts#repairToolEntries` → `repair_structure` in the tool map; label the slice documentation-only.
- **Positive regression:** One provider-visible repair tool restores protected structures.
- **Negative regression:** No agent expects a second registered repair tool or double-charges a repair.

## G2-04 (Low) — `manage_greenhouse` is one `field_work` tool with an internal action switch
- **Current:** `registry/greenhouse.ts#greenhouseToolEntries:38-241` registers exactly one tool `manage_greenhouse`, `domain: 'field_work'`, dispatching enable/disable/service/climate/scout/beneficials/status (`:57-237`). No separate `setGreenhouseClimate`/`scoutGreenhouse` tool names exist. **source-verified.**
- **Fix (exact symbols):** Document the single tool and its action enum in `lat.md/tool-catalog.md`; keep scout/beneficials keys provider-visible.
- **Positive regression:** All actions reachable through one provider-visible tool with one registration.
- **Negative regression:** No shadow registration of climate helpers as buyable machines exists.

## Verified present (no finding)
`enable/disable/set/service` climate helpers (`greenhouse-climate.ts`), live night advance (`labor-system.ts:698`), stored setpoints driving night/disease, scout and beneficial release with crop-pest compatibility (`registry/greenhouse.ts:110-185`), `applyStructureWeatherDamage:1001` / `protectAssetsFromFlood:1320` reaching structures, condition-driven resale (`machinery.ts:400,477`), ledger/NAV/invariants — all **source-verified**.
