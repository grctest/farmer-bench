# Findings and fixes — NPC `npc-hansen`

All findings are **source-verified** against current `src/farmbench`. Source-only audit: no dispatcher probe, no `bun test`, no check chain, no live provider. Severity as defined in the prompt.

---

## NH-01 — High: advertised farm-NAV scoring effect is absent

**Where.** `src/farmbench/engine/competitor-arena.ts:24-25` (`NPC_CUSTOM_WORK_NAV_BPS_AT_FULL_CAPACITY = 20`) and its sole production use at `181-184` inside `createCompetitorSystem`; `src/farmbench/engine/scoring.ts#scoreFarmRun:968-1010` and `navAssetTotalCents:1022-1042` contain no arena or constant reference.

**Impact.** The prompt's stage-4 contract — "prices NPC capacity into scoring only when the arena is live; an absent arena stays bit-identical" — is false as implemented. NPC capacity changes *NPC* NAV/cash (`competitor-arena.ts:195-208`) and farm elevator queue cost (`logistics.ts:561-573`), but `scoreFarmRun` never sees the arena. An agent cannot reason about a scored NAV penalty/return from npc-hansen capacity; the advertised lever is dead.

**Fix.** Either implement the promised scoring seam (e.g. pass a state-derived `npcContractorCapacityPct`/active-arena flag into `scoreFarmRun` and apply a bounded bps adjustment to terminal NAV with a matching opening-state basis) or remove the scoring claim from documentation and keep the real queue-cost effect as the single authority. Any implementation must keep an absent arena producing an identical score for identical farm states.

- **Positive regression:** with an arena containing npc-hansen at 35%, the farm terminal NAV differs from the identical no-arena run by the published bounded bps amount, disclosed in the score breakdown.
- **Negative regression:** with no `state.competitors`, `scoreFarmRun` output is byte-identical to today's output for the same opening/terminal states.

---

## NH-02 — Medium: shared elevator occupancy uses only the first competitor

**Where.** `competitor-arena.ts#elevatorSlots:110-135` takes `catalog.competitors[0]` for `bookedUnits` and `ownerId`; `competitorArenaSummary:272-274` sums capacity across all competitors; catalog `competitors.json:5-56` declares four.

**Impact.** npc-hansen (first) alone supplies 1,750 booked bu/day to the physical slots, while the public summary reports the sum of all four declarations (120%). The "shared arena" is in fact single-owner for slot occupancy; other NPCs' declared capacity is advisory in the summary but absent from the constraint. For the audited entity the slot is real, but the disclosure overstates how the arena is composed.

**Fix.** In `elevatorSlots`, aggregate `competitorBookedUnits` over all catalog competitors with a bounded total (cap at `capacityUnits`) and publish per-owner contributions, so `npcContractorCapacityPct` and physical `bookedUnits` come from the same set of definitions.

- **Positive regression:** all four competitors' declared capacities appear in slot `bookedUnits` and the summary total matches the slot occupancy for the day.
- **Negative regression:** a catalog with no competitors produces zero booked units and `contractorSource:'seeded_regional_market'` with no crash.

---

## NH-03 — Low: named `advanceCompetitorArenaState` is not the production tick path

**Where.** `competitor-arena.ts#advanceCompetitorArenaState:287-295` (runs `createCompetitorSystem(catalog).run(state, {completedClock: state.clock})`); production installation at `engine/systems.ts:211-212`, `facade.ts:286-291`, `runner/dispatcher.ts:412`.

**Impact.** The audited symbol exists and advances an arena, but it is a validity/public wrapper; the canonical daily advance is the `TickSystem`. An auditor probing only the named helper would not be exercising the production path. The helper also reuses `state.clock` as the completed clock, which is fine for validity checks but not evidence of a real tick.

**Fix.** Document the helper as a validity convenience and point probes at `createCompetitorSystem(...).run(state, {completedClock})` or the installed systems pipeline; or make the helper delegate to the same clock source used by `runTick`.

- **Positive regression:** a probe of the installed `TickSystem` advances `lastUpdateDay` exactly once per completed clock.
- **Negative regression:** repeated reads of `get_competitors` leave `lastUpdateDay` unchanged.

---

## NH-04 — Low: `get_competitors` does not itself refuse on a full queue

**Where.** `tools/registry/advanced-systems.ts#competitorsTool:1847-1914` (pure read, always `OK`); `tools/registry/logistics.ts:645-655,1235-1255` (`SLOT_FULL` with `npcBookedBu`, `nextAvailableDay`, `schedule_delivery`).

**Impact.** The prompt's reachability stage attributes the full-queue refusal to the discovery tool. In source the refusal is correctly emitted by the write path; the read tool publishes occupancy but cannot refuse. Materially this is a naming/documentation drift, not a missing capability.

**Fix.** Describe `get_competitors` as the disclosure tool and `schedule_delivery`/sale handlers as the gate; optionally include a `queueStatus:'full'` hint in the read payload so an agent can anticipate the refusal.

- **Positive regression:** occupancy at capacity produces a read hint plus a `SLOT_FULL` write refusal naming the next available day.
- **Negative regression:** a read with no arena returns the seeded-market summary and no fabricated NPC hint.

---

No source, test, catalog, config or `lat.md/` file was modified during this audit.
