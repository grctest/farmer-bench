# Findings and fixes — NPC prairie (`npc-prairie`) competitor entity

Verdict: **Partially functional** — every finding below was re-derived from current source; none relies on a prior report for its status.

**Audit persona (fixed for every stage).** Seed `audit-rerun3-b014` (source-only: no public-dispatcher or model run was authorised); ruleset `standard` (`CANONICAL` ruleset id); opening scenario `CANONICAL_OPENING_ID` (standard opening, yearIndex 0); horizon 365 days with week 30 in March. Source-derived arithmetic is **source-verified**; prior dated reports are **committed-artifact**; no claim in this folder is **runtime-probed** because no fixed-seed dispatcher probe was authorised. `bun test`, the full check chain and live model providers were not run. A helper, constant, notice or state field with no live caller is not an implemented loop.

**Evidence labels.** `source-verified` = direct read of current `src/farmbench` at re-run time; `committed-artifact` = dated prior report, evidence of a claim but not proof of today's behaviour; `runtime-probed` = executed fixed-seed probe (none in this re-run); `historical` = superseded claim.

## NP-01 — High: 1,120 acres / 55% share never reduce agent capacity

**Where.** `runner/competitors.ts#shareArenaCapacity:226-260` is the only helper that consumes `contractorCapacityPct` into a farm share, and it has no live caller. `competitor-arena.ts#elevatorSlots:110-113` books only the first catalog row.

**Impact.** Stage 4's measurable reduction of agent capacity from this entity is false; the largest neighbour contributes no physical slots and no contractor drawdown.

**Fix.** Wire `shareArenaCapacity` into the public market read and contractor capacity context; aggregate all definitions into `elevatorSlots`.

- **Positive regression:** The arena run shows reduced `farmContractorSharePct` and additional slot occupancy versus a no-arena run.
- **Negative regression:** The arena run shows reduced `farmContractorSharePct` and additional slot occupancy versus a no-arena run.

**Evidence class:** source-verified.

---

## NP-02 — High: Pressures are not bounded by any live caller

**Where.** `runner/competitors.ts#DAILY_RETURN_BPS:85-89` gives aggressive `4`, and `clearSharedMarket:184` uses a flat `0.12 bu/ac/day`; but neither `advanceCompetitorArena` nor `clearSharedMarket` is invoked by run-open or the tick system (`engine/competitor-arena.ts#createCompetitorSystem` uses its own `DAILY_RETURN_BPS:35-41` with aggressive `5`).

**Impact.** Two inconsistent aggressive return tables exist; only the engine one is live. The advertised "deterministic and shared" pressure table is advisory-only.

**Fix.** Choose one authority: call `advanceCompetitorArena`/`clearSharedMarket` from the live path, or document the runner table as validity-only.

- **Positive regression:** A live tick uses the published aggressive rate and bounded basis.
- **Negative regression:** A no-arena run stays bit-identical.

**Evidence class:** source-verified.

---

## NP-03 — Medium: Relative rank is not published; no official-board mixing occurs because nothing calls it

**Where.** `runner/competitors.ts#relativeNavRanking:276-310` is reachable only via `validity/competitors.ts#relativeNavEvidence:36`; `get_competitors` publishes raw rows.

**Impact.** Stage 5's upside/downside reporting beside the farm is absent from the public tool surface.

**Fix.** Publish the ranked rows from the competitor read tool while keeping `scoreFarmRun` unchanged.

- **Positive regression:** A read shows this competitor beside the farm with rank and `relativeToFarmPct`.
- **Negative regression:** The official board is unchanged.

**Evidence class:** source-verified.

---

## NP-04 — Low: Tick determinism is source-derived, not runtime-probed

**Where.** `createCompetitorSystem.run:165-228` keys `competitorJitter` on `sharedMarketId:id:yearIndex:day`; `facade.ts:288-291`/`dispatcher.ts:459-463` install it. No dispatcher run was authorised.

**Impact.** Same-seed determinism follows from the pure hash inputs but is not runtime-proven.

**Fix.** Authorise a fixed-seed replay probe for a runtime determinism claim.

- **Positive regression:** Identical seeds yield identical arena hashes.
- **Negative regression:** A second season does not accumulate phantom units.

**Evidence class:** source-verified.

---

## Now-fixed items (verified resolved — removed from the active finding set)

- **Arena row is live on the canonical tick** — `createCompetitorSystem` is installed in `facade.ts:288-291`, `dispatcher.ts:459-463`, `systems.ts:211-212`; this row is mapped by `definitions.get(competitor.id)` (`competitor-arena.ts:160-176`). Evidence: `source-verified`.
- **Seeded opening never reads farm state** — `competitorOpeningEconomics:51-73` uses only the definition and seed. Evidence: `source-verified`.
- **Duplicate bookings are structurally avoided** — `createCompetitorSystem.run` early-returns on an already-completed clock (`competitor-arena.ts:169-174`), so one tick yields one update. Evidence: `source-verified`.

No source, test, catalog, configuration, prompt, golden artifact or `lat.md/` file was modified during this re-run.
