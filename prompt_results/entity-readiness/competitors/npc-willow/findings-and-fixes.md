# Findings and fixes — NPC willow (`npc-willow`) competitor entity

Verdict: **Partially functional** — every finding below was re-derived from current source; none relies on a prior report for its status.

**Audit persona (fixed for every stage).** Seed `audit-rerun3-b014` (source-only: no public-dispatcher or model run was authorised); ruleset `standard` (`CANONICAL` ruleset id); opening scenario `CANONICAL_OPENING_ID` (standard opening, yearIndex 0); horizon 365 days with week 30 in March. Source-derived arithmetic is **source-verified**; prior dated reports are **committed-artifact**; no claim in this folder is **runtime-probed** because no fixed-seed dispatcher probe was authorised. `bun test`, the full check chain and live model providers were not run. A helper, constant, notice or state field with no live caller is not an implemented loop.

**Evidence labels.** `source-verified` = direct read of current `src/farmbench` at re-run time; `committed-artifact` = dated prior report, evidence of a claim but not proof of today's behaviour; `runtime-probed` = executed fixed-seed probe (none in this re-run); `historical` = superseded claim.

## NW-01 — High: Small but nonzero pressure is not applied

**Where.** `runner/competitors.ts#clearSharedMarket:178-193` and `#shareArenaCapacity:237-259` are the only pressure helpers and have no caller outside `validity/competitors.ts`. `competitor-arena.ts#elevatorSlots:110-113` books only the first row.

**Impact.** With 60 acres / 10% share this entity contributes 0 bushels and 0 contractor drawdown to the live agent arena, contradicting the "small but nonzero" contract.

**Fix.** Aggregate all definitions in `elevatorSlots` and wire `clearSharedMarket`/`shareArenaCapacity` into live reads.

- **Positive regression:** Arena-on and arena-off runs differ by this row's bounded contribution.
- **Negative regression:** Removing the row removes exactly that contribution.

**Evidence class:** source-verified.

---

## NW-02 — High: Relative NAV row is not published

**Where.** `relativeNavRanking:276-310` is only called by `validity/competitors.ts#relativeNavEvidence:36`; the competitor tool publishes raw `publicCompetitorRows`.

**Impact.** The entity's band and rank are not disclosed beside the farm on any tool surface.

**Fix.** Publish ranked rows from the competitor read tool; keep the official board untouched.

- **Positive regression:** A tool read shows the `npc-willow` row with rank and relative % while the official board is unchanged.
- **Negative regression:** A tool read shows the `npc-willow` row with rank and relative % while the official board is unchanged.

**Evidence class:** source-verified.

---

## NW-03 — Medium: Apiary/pollination contention is asserted but not wired

**Where.** The row carries crops alfalfa/canola (`competitors.json:50`), but no code path consumes those crop ids into apiary pollination demand. Search of `src/farmbench` shows no cross-reference from competitor arena to apiary state.

**Impact.** Stage 4's pollination contention claim is unsupported by any caller; only generic NAV/capacity values move.

**Fix.** Either implement a bounded pollination-pressure seam or document apiary contention as out of scope for this entity.

- **Positive regression:** A live apiary read reflects a bounded competitor pollination draw.
- **Negative regression:** No arena leaves the apiary unchanged.

**Evidence class:** source-verified.

---

## NW-04 — Low: Runtime determinism not probed

**Where.** `competitorOpeningEconomics:51-73` and `createCompetitorSystem.run:165-228` are pure seed/clock functions; no dispatcher probe was authorised.

**Impact.** Source proves bounded, seed-derived economics but not a replayed 365-day result.

**Fix.** Authorise a fixed-seed probe for any runtime claim.

- **Positive regression:** Same seed reproduces the same arena hash.
- **Negative regression:** A second season has no phantom units.

**Evidence class:** source-verified.

---

## Now-fixed items (verified resolved — removed from the active finding set)

- **Catalog row is unique with published bands** — One `npc-willow` row; `contractor_capacity_pct:10`, conservative behaviour, low-confidence provenance. Evidence: `source-verified`.
- **Seeded opening is shared** — `competitorState` and `runner/competitors.ts#competitorFarm` both call `competitorOpeningEconomics`. Evidence: `source-verified`.
- **Arena survives ticks and year boundary** — `elevatorSlots` uses modulo-365 day and `SLOT-<year>-<day>` ids with prior farm reservations preserved (`competitor-arena.ts:114-136`). Evidence: `source-verified`.

No source, test, catalog, configuration, prompt, golden artifact or `lat.md/` file was modified during this re-run.
