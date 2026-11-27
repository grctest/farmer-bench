# Findings and fixes — greenhouse seam / protected structures

Ranking: **Critical** = core-loop blocker / state corruption / harness crash / money mint; **High** = advertised capability dead, materially misleading, economically exploitable or major compliance gap; **Medium** = partial mechanic, hidden state or material agent friction; **Low** = localized schema/document/helper drift.

All findings are **source-verified** from current `src/` (no runtime probe). Counts: Critical 0 · High 0 · Medium 2 · Low 2.

Stale prior-audit claims re-derived as **not current**: dormant disease/IPM claim (now `advanceGreenhouseNight` via `labor-system.ts:698`, `greenhouseSettlementDiseaseFactor` via `agronomy.ts:1174`, scouting/beneficials via `greenhouse.ts:110-185`).

---

## G2-01 (Medium) — `enableGreenhouseClimate` requires a `protectedStructure` prerequisite

**Current:** `engine/greenhouse-climate.ts#enableGreenhouseClimate` (`:90-118`) returns `PREREQUISITE` when `field.protectedStructure === undefined` and `ALREADY_CONTAINED` when a climate exists. A bare climate-less field cannot be enabled under the greenhouse label.

**Required / fix:** Publish the prerequisite in the tool description and observation (next enabling tool: install protected cover).

- Positive regression: A covered field enables a climate once; a second enable returns `ALREADY_CONTAINED` with no state change.
- Negative regression: A bare field returns `PREREQUISITE` and takes no energy charge.

## G2-02 (Medium) — Two disease factors: the published curve is not the settlement authority

**Current:** `greenhouseDiseaseFactor` (`greenhouse-climate.ts:196-208`) is the published humidity curve used by `manage_greenhouse action=status` (`greenhouse.ts:206-213`); `greenhouseSettlementDiseaseFactor` (`:246-269`) blends weather and degree-hours and is the settlement authority (`agronomy.ts:1174`).

**Required / fix:** Have status publish `greenhouseSettlementDiseaseFactor` or label both factors explicitly so an agent does not read an optimistic curve while settlement uses a harsher one.

- Positive regression: Status disease pressure matches the factor applied to crop quality at harvest.
- Negative regression: A cold heating night raises settlement pressure and observable status pressure together.

## G2-03 (Low) — `repairStructureToolEntries` is a filter alias, not a separate registration

**Current:** `tools/registry/machinery-repair.ts:561` exports `repairStructureToolEntries = repairToolEntries.filter(name==='repair_structure')`; registration uses `repairToolEntries` (`machinery.ts:1628`) and the structure branch mutates `state.structures` (`machinery-repair.ts:297-395`). Repair of protected structures reaches the registered `repair_structure` entry.

**Required / fix:** Cite `machinery-repair.ts#repairToolEntries` → `repair_structure` in the tool map; state that the slice is documentation-only.

- Positive regression: One provider-visible repair tool restores protected structures, posting cash once.
- Negative regression: No agent expects the slice to be a second registered tool or double-charges a repair.

## G2-04 (Low) — `manage_greenhouse` is one `field_work` tool with an internal action switch

**Current:** `greenhouseToolEntries` (`greenhouse.ts:38-241`) registers exactly one tool `manage_greenhouse`, `domain: 'field_work'`, dispatching enable/disable/service/climate/scout/beneficials/status. No separate `setGreenhouseClimate`/`scoutGreenhouse` tool names exist.

**Required / fix:** Document the single tool and its action enum; keep scout/beneficials keys provider-visible.

- Positive regression: All eight actions are reachable through one provider-visible tool with one registration.
- Negative regression: No shadow registration of climate helpers as buyable machines exists.
