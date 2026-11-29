# Findings and fixes — NPC `npc-hansen` (shared market-arena entity)

Verdict: **Partially functional** — every finding below was re-derived from current source; none relies on a prior report for its status.

**Audit persona (fixed for every stage).** Seed `audit-rerun3-b014` (source-only: no public-dispatcher or model run was authorised); ruleset `standard` (`CANONICAL` ruleset id); opening scenario `CANONICAL_OPENING_ID` (standard opening, yearIndex 0); horizon 365 days with week 30 in March. Source-derived arithmetic is **source-verified**; prior dated reports are **committed-artifact**; no claim in this folder is **runtime-probed** because no fixed-seed dispatcher probe was authorised. `bun test`, the full check chain and live model providers were not run. A helper, constant, notice or state field with no live caller is not an implemented loop.

**Evidence labels.** `source-verified` = direct read of current `src/farmbench` at re-run time; `committed-artifact` = dated prior report, evidence of a claim but not proof of today's behaviour; `runtime-probed` = executed fixed-seed probe (none in this re-run); `historical` = superseded claim.

## NH-01 — High: Advertised farm-NAV scoring lever is dead

**Where.** `engine/competitor-arena.ts:25` defines `NPC_CUSTOM_WORK_NAV_BPS_AT_FULL_CAPACITY = 20`; its only production reader is `createCompetitorSystem` at `:181-184`, which updates **NPC** NAV/cash (`:195-208`). `engine/scoring.ts` contains zero arena/competitor references (direct read, 0 matches).

**Impact.** Stage 4 claims NPC capacity prices into farm scoring only when the arena is live and that an absent arena stays bit-identical. The scoring consequence is absent for both cases; only `logistics.ts:561-573` queue cost is real.

**Fix.** Implement a bounded state-derived NPC-capacity adjustment in `scoreFarmRun` gated on `state.competitors !== undefined`, or delete the scoring claim and name queue cost as the sole authority.

- **Positive regression:** With an arena and a live `npc-hansen`, terminal NAV differs from the bit-identical no-arena run by the disclosed bounded amount.
- **Negative regression:** With no arena, `scoreFarmRun` is unchanged.

**Evidence class:** source-verified.

---

## NH-02 — Medium: Elevator occupancy is single-owner (first catalog row only)

**Where.** `competitor-arena.ts#elevatorSlots:104-137` uses `catalog.competitors[0]` for `bookedUnits` (`:110-113`) and `ownerId` (`:134`); `competitorArenaSummary:264-275` aggregates all four competitors; the catalog has four rows.

**Impact.** Only `npc-hansen` contributes physical booked units (35% × 5,000 = 1,750 bu/day); the published summary reports the sum of all four declarations, so the disclosed constraint overstates how it is composed.

**Fix.** In `elevatorSlots`, sum `competitorBookedUnits` over every catalog competitor capped at `capacityUnits`, and publish per-owner contributions.

- **Positive regression:** All four competitors appear in slot `bookedUnits` and the summary matches per-day occupancy.
- **Negative regression:** A catalog with no competitors yields zero booked units with `contractorSource:seeded_regional_market` and no crash.

**Evidence class:** source-verified.

---

## NH-03 — High: Runner shared-capacity/basis helpers have no live player caller

**Where.** `runner/competitors.ts#shareArenaCapacity:226`, `#clearSharedMarket:165` and `#relativeNavRanking:276` have no caller outside `validity/competitors.ts` and public re-exports (direct search of `src/farmbench`, 0 other matches). Live reads use `competitorArenaSummary`/`publicCompetitorRows` (`advanced-systems.ts:2038-2039`, `foundation.ts:681,727`).

**Impact.** The entity-specific claim that NPC contractor share and acres reduce the agent's available capacity or move the shared basis is not executed on any game or tool path; only elevator slots create physical scarcity.

**Fix.** Wire these helpers into `get_shared_market`/`get_competitors` and the sale/settlement path, or document them as validity-only and remove the live-effect claim.

- **Positive regression:** A booked NPC week reduces `availableCrewDays` in a public read and basis moves in a settlement.
- **Negative regression:** With no arena the same read stays seeded and no phantom pressure appears.

**Evidence class:** source-verified.

---

## NH-04 — Low: Named advance helper is a validity wrapper, not the production tick

**Where.** `competitor-arena.ts#advanceCompetitorArenaState:287-295` delegates to `createCompetitorSystem(catalog).run(...)`; production installs the system in `facade.ts:288-291`, `runner/dispatcher.ts:459-463` and `engine/systems.ts:211-212`.

**Impact.** Probing only the named helper does not exercise the canonical completed-clock `TickSystem`.

**Fix.** Document the helper as a validity convenience and direct probes at the installed tick system.

- **Positive regression:** The installed system advances `lastUpdateDay` exactly once per completed clock.
- **Negative regression:** Repeated `get_competitors` reads leave it unchanged.

**Evidence class:** source-verified.

---

## NH-05 — Low: `get_competitors` is a pure read; it cannot refuse a full queue

**Where.** `advanced-systems.ts#competitorsTool:2003-2070` (order 112, phase `*`, readOnly) always returns `OK`; `SLOT_FULL` with `npcBookedBu`/`nextAvailableDay` is in `logistics.ts:643-655,1233-1262`.

**Impact.** Stage 5 attributes the refusal to discovery; in source disclosure and refusal are separate. Naming drift, not a missing capability.

**Fix.** Describe the tool as disclosure or add a `queueStatus:"full"` hint to its payload.

- **Positive regression:** A full day yields both a read hint and a `SLOT_FULL` write refusal naming the next day.
- **Negative regression:** A read with no arena returns the seeded-market summary.

**Evidence class:** source-verified.

---

## Now-fixed items (verified resolved — removed from the active finding set)

- **Arena creation on run open is live** — `facade.ts:164-172` calls `createCompetitorArenaState` whenever `catalog.competitors` is defined (previously reported missing). Evidence: `source-verified`.
- **Canonical tick wiring is live** — `facade.ts:288-291`, `dispatcher.ts:459-463`, `systems.ts:211-212`, `tick.ts:39` install `createCompetitorSystem` as the `competitors` system. Evidence: `source-verified`.
- **Competitor tools exposed** — `get_competitors` is in `advancedSystemsToolEntries:2084`; `get_shared_market` spreads the same `competitorArenaSummary` discriminator. Evidence: `source-verified`.

No source, test, catalog, configuration, prompt, golden artifact or `lat.md/` file was modified during this re-run.
