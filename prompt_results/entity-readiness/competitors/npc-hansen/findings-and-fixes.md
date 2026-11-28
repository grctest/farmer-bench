# Findings and fixes — NPC `npc-hansen`

Verdict: **Partially functional**. The arena is live, redacted and physically constrains elevator slots, but the advertised farm-scoring lever is dead and occupancy attribution is misleading. Source-only; no runtime probe.

**Audit persona (recorded once, used for every stage).** Seed `audit-028-fixed-seed` (fixed, source-only — no dispatcher or model run was made); ruleset/difficulty `standard` (`src/farmbench/catalog/data/run-modes/modes.json`); opening scenario `standard` (`CANONICAL_OPENING_ID`, `src/farmbench/engine/state/opening-scenarios.ts:23`); horizon 365 days, yearIndex 0. Source-derived arithmetic is labelled **source-verified**; committed reports are labelled **committed-artifact** (dated evidence only); no claim in this folder is labelled **runtime-probed** because no public-dispatcher probe was authorized. No `bun test`, check chain, or live provider was run.

**Evidence labels.** `source-verified` = read from current `src/farmbench` at audit time; `committed-artifact` = prior dated report, not proof of current behavior; `runtime-probed` = executed fixed-seed probe (none in this audit); `historical` = superseded claim. A helper, constant, notice or state field without a live caller is not treated as an implemented loop.

---

## NH-01 — High: advertised farm-NAV scoring effect is absent

**Where.** `engine/competitor-arena.ts:24-25` defines `NPC_CUSTOM_WORK_NAV_BPS_AT_FULL_CAPACITY = 20`; its only production use is `:181-184` inside `createCompetitorSystem`, which updates NPC NAV/cash (`:195-208`). `engine/scoring.ts` contains no arena or constant reference (verified by direct search).

**Impact.** Stage 4's contract — NPC capacity prices into farm scoring only when the arena is live, absent arena bit-identical — is false. Real effects are NPC NAV and elevator queue cost (`logistics.ts:561-573`); the advertised scored lever is dead.

**Fix.** Either implement the scoring seam (state-derived NPC capacity/active flag into `scoreFarmRun` with a bounded bps adjustment and identical no-arena basis) or remove the scoring claim and keep queue cost as the sole authority.

- **Positive regression:** With an arena containing npc-hansen at its published capacity, terminal NAV differs from the identical no-arena run by the disclosed bounded amount.
- **Negative regression:** With no `state.competitors`, `scoreFarmRun` output remains byte-identical to the current implementation for the same states.

**Evidence class:** source-verified.

---

## NH-02 — Medium: shared elevator occupancy uses only the first competitor

**Where.** `competitor-arena.ts#elevatorSlots:104-137` takes `catalog.competitors[0]` for `bookedUnits` and `ownerId` (`:110-113,134`); `competitorArenaSummary:272-283` aggregates all competitors; `catalog/data/competitors/competitors.json` declares four.

**Impact.** npc-hansen (catalog first) alone supplies its booked units to the physical slots while the public summary reports the sum of all declarations. The shared arena is single-owner for occupancy, so the summary overstates how the constraint is composed.

**Fix.** In `elevatorSlots`, aggregate `competitorBookedUnits` over all catalog competitors with a cap at `capacityUnits` and publish per-owner contributions.

- **Positive regression:** All declared competitors' capacities appear in slot `bookedUnits` and the summary matches occupancy for the day.
- **Negative regression:** A catalog with no competitors yields zero booked units and `contractorSource:'seeded_regional_market'` without a crash.

**Evidence class:** source-verified.

---

## NH-03 — Low: named `advanceCompetitorArenaState` is a validity wrapper, not the production tick

**Where.** `competitor-arena.ts#advanceCompetitorArenaState:287-295` calls `createCompetitorSystem(catalog).run(state,{completedClock:state.clock})`; the production system is installed through `engine/systems.ts:211-212`, `facade.ts:286-291` and `runner/dispatcher.ts:412`.

**Impact.** The named helper advances an arena, but an auditor probing only it is not exercising the canonical daily `TickSystem` or a completed-clock advance.

**Fix.** Document the helper as a validity convenience and point probes at the installed `TickSystem`, or delegate it to the same clock source as `runTick`.

- **Positive regression:** A probe of the installed system advances `lastUpdateDay` exactly once per completed clock.
- **Negative regression:** Repeated `get_competitors` reads leave `lastUpdateDay` unchanged.

**Evidence class:** source-verified.

---

## NH-04 — Low: `get_competitors` is a pure read and does not itself refuse a full queue

**Where.** `tools/registry/advanced-systems.ts#competitorsTool:1850-1914` always returns `OK`; the `SLOT_FULL` refusal with `npcBookedBu`, `nextAvailableDay` and `schedule_delivery` lives in `tools/registry/logistics.ts:648,1253`.

**Impact.** Stage 5 attributes the refusal to the discovery tool; in source the disclosure tool cannot refuse and the write path does. This is naming drift, not a missing capability.

**Fix.** Describe `get_competitors` as disclosure and optionally add a `queueStatus:'full'` hint to its payload.

- **Positive regression:** Full occupancy yields a read hint plus a `SLOT_FULL` write refusal naming the next available day.
- **Negative regression:** A read with no arena returns the seeded-market summary and no fabricated NPC hint.

**Evidence class:** source-verified.

---

## Now-fixed items (recently resolved — not current findings)

No recently fixed item was found for this entity: `competitor-arena.ts`, `scoring.ts` and the competitor tool entries are unchanged relative to the dated report, and all four findings remain source-verified against current symbols.

No source, test, catalog, configuration or `lat.md/` file was modified during this audit.
