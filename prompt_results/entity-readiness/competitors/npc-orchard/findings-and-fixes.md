# Findings and fixes — NPC orchard (`npc-orchard`) competitor entity

Verdict: **Partially functional** — every finding below was re-derived from current source; none relies on a prior report for its status.

**Audit persona (fixed for every stage).** Seed `audit-rerun3-b014` (source-only: no public-dispatcher or model run was authorised); ruleset `standard` (`CANONICAL` ruleset id); opening scenario `CANONICAL_OPENING_ID` (standard opening, yearIndex 0); horizon 365 days with week 30 in March. Source-derived arithmetic is **source-verified**; prior dated reports are **committed-artifact**; no claim in this folder is **runtime-probed** because no fixed-seed dispatcher probe was authorised. `bun test`, the full check chain and live model providers were not run. A helper, constant, notice or state field with no live caller is not an implemented loop.

**Evidence labels.** `source-verified` = direct read of current `src/farmbench` at re-run time; `committed-artifact` = dated prior report, evidence of a claim but not proof of today's behaviour; `runtime-probed` = executed fixed-seed probe (none in this re-run); `historical` = superseded claim.

## NO-01 — High: `shareArenaCapacity` is unwired: acres and contractor share do not reduce agent capacity

**Where.** `runner/competitors.ts#shareArenaCapacity:226-260` computes `farmLabourSharePct`/`farmContractorSharePct`, but has no caller outside `validity/competitors.ts:18` and public re-exports (0 other matches in `src/farmbench`). Live reads use `competitorArenaSummary` only.

**Impact.** Stage 4's "20% contractor share reduces agent capacity" is not executed. The only physical scarcity is `competitorQueueBuForDay` on elevator slots, which uses the **first** catalog row, not this one.

**Fix.** Call `shareArenaCapacity` from the published market read and the contractor-capacity context, with the farm's base crew/pool as inputs.

- **Positive regression:** A run with `npc-orchard` shows a lower `farmContractorSharePct` than the no-arena run.
- **Negative regression:** Removing the arena restores the seeded share.

**Evidence class:** source-verified.

---

## NO-02 — High: `relativeNavRanking` is never called by a player-visible surface

**Where.** `runner/competitors.ts#relativeNavRanking:276-310` is used only by `validity/competitors.ts#relativeNavEvidence:36`. `get_competitors` (`advanced-systems.ts:2038-2041`) publishes arena summary and raw rows, not ranked relative rows.

**Impact.** Stage 5's "published band and relative NAV disclosed beside the farm" is not reachable through any tool; the "never enters the official leaderboard" property holds trivially because nothing publishes it.

**Fix.** Add the ranking to `get_competitors` (or a dedicated read) with `isFarm` and `relativeToFarmPct`, leaving `scoreFarmRun` untouched.

- **Positive regression:** A tool read shows the farm row and this competitor with rank/relative %.
- **Negative regression:** The official board output stays unchanged.

**Evidence class:** source-verified.

---

## NO-03 — Medium: `clearSharedMarket` is advisory-only: local basis is not moved

**Where.** `runner/competitors.ts#clearSharedMarket:165-208` derives `totalNpcSupplyBu = npcAcres × 0.12` and `localBasisCents`, but has no caller except `validity/competitors.ts:16` and re-exports; `engine/market-sale-paths.ts`/`logistics.ts` price sales from their own state-derived terms.

**Impact.** The "180 acres move the market basis" claim has no live settlement path for this or any competitor.

**Fix.** Use `clearSharedMarket` in the sale-price authority or remove the live-basis claim.

- **Positive regression:** A sale while the arena is live prices at the derived basis.
- **Negative regression:** With no arena, price is unchanged.

**Evidence class:** source-verified.

---

## NO-04 — Medium: Zero physical elevator occupancy for this row

**Where.** `competitor-arena.ts#elevatorSlots:110-113,134` books only `catalog.competitors[0]` (`npc-hansen`); `npc-orchard` is the second row, so `competitorBookedUnits` is never applied to its slots.

**Impact.** The published `npcContractorCapacityPct` summary includes this row while the physical slots it is supposed to contend for do not.

**Fix.** Aggregate all definitions in `elevatorSlots` and publish per-owner contributions.

- **Positive regression:** This competitor's 20% share appears in daily `bookedUnits`.
- **Negative regression:** A catalog without it reduces booked units accordingly.

**Evidence class:** source-verified.

---

## NO-05 — Low: Seeded opening cannot be forged, but no runtime replay was probed

**Where.** `competitorOpeningEconomics:51-73` reads only `definition` and `seed` (`competitorJitter`); `runner/competitors.ts#competitorFarm:45-65` copies catalog fields. No dispatcher probe was authorised.

**Impact.** Source proves no live farm-state read and bounded ±2% NAV / 45–55 standing; it cannot prove a dispatcher run reproduces the band.

**Fix.** Authorise a fixed-seed dispatcher probe if runtime determinism must be claimed.

- **Positive regression:** Two runs at the same seed produce identical arena hashes.
- **Negative regression:** A different seed produces a different band.

**Evidence class:** source-verified.

---

## Now-fixed items (verified resolved — removed from the active finding set)

- **Seeded opening is shared between engine and runner** — Both `engine/competitor-arena.ts#competitorState:75-95` and `runner/competitors.ts#competitorFarm:45-65` call the same `competitorOpeningEconomics`. Evidence: `source-verified`.
- **Catalog row is unique and validated** — One `npc-orchard` row in `competitors.json`; `CompetitorCatalog` schema validation at load; no shadow registration. Evidence: `source-verified`.
- **Arena tick de-duplicates per completed clock** — `createCompetitorSystem.run` returns unchanged state when `lastUpdateYearIndex/lastUpdateDay` already match (`competitor-arena.ts:169-174`). Evidence: `source-verified`.

No source, test, catalog, configuration, prompt, golden artifact or `lat.md/` file was modified during this re-run.
