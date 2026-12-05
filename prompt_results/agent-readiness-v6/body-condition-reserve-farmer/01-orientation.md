# 66 Stage 1 — Orientation

Trace: `get_herd_status`, `get_observation`, `track_condition mode=start|stop`.

## Evidence matrix

| Item | Evidence | File:symbol |
|---|---|---|
| Tool/schema | `get_herd_status` foundation read (order 130, livestock domain; description promises condition/reserves/cover/frozen/BCS trend); `manage_livestock` order 81 M/A/E `available: livestock.length>0, prerequisite: livestock`; `track_condition` order 91.5 same gates; `manage_water` 81.2 | `tools/registry/foundation.ts:134-140,253,1006`; `tools/livestock/livestock.ts:82-158`; `tools/registry/animal-care.ts:849-901` |
| Registration | Single entries each; foundation entries are **not** `placeholder:true` despite table name (lat tool-plumbing) — provider-visible | `foundation.ts` PLACEHOLDER_TOOLS mapped via `invokeE2` |
| Handler | `herdStatus(state, herdId, detail, cursor, limit, context)`: per herd computes reserves via `reserveQualityReport` with **derived** weather (`weatherForStateRead`) + `waterSystemStatus.heaterEffective`; `bcsTrend(herd.conditionScoreHistory ?? [])`; alerts incl. withdrawal/colostrum/reserve/drench with enabling tools | `foundation.ts:253-522` |
| Mutation | Reads: none. `track_condition start`: seeds `conditionScoreHistory` from current `conditionScore` (or `[]`); `stop`: deletes seam. Returns `{tracking, history?, trend}` | `animal-care.ts:857-899` |
| Night caller | History append: livestock tick `nextBcsHistory` Night-only (02) | `engine/livestock-tick.ts:1671` |
| State | `herd.conditionScore, conditionScoreHistory[≤14], feedReserveKg/ValueCents, waterReserveL, healthPct, waterQuality` | as above |
| Observation | Standard (`detail=herd`) base: `conditionScore, reserves{feed/waterDaysRemaining, usable*, alerts[]}, bcsTrend, water{frozenFraction, drinkable*}, thermal{thi,windChill,danger}, care, alerts[]` with `enablingTool` validated via `validateRegisteredToolReference`, falling back to `get_observation` | `foundation.ts:395-694` |
| Ledger/NAV | Read-only | — |
| Evidence class | source-verified | — |
| Gate verdict | **Partial — BC-02, BC-01 resolved** | below |

**BC-01 resolved — confirmed:** grep `feed_livestock` over `src/` = no files.
Reserve alerts name `manage_livestock`/`manage_water`/`get_herd_status`
(`engine/livestock-reserves.ts#reserveAlerts:764-822`,
`#nutritionShareAlerts:866-889` — latter dead, see 04); herdStatus reserve
alerts use `manage_livestock` (`foundation.ts:500-507`); colostrum alert
names registered `give_colostrum`. Do not re-report.

**BC-02 (still open):** standard base contains **no** `worstHunger`,
`worstThirst`, `affectedHead`, `hungryHeads/thirstyHeads`. Those fields exist
only in `HerdDetailNutritionStatus` (`livestock-reserves.ts:825-864`) whose
sole definition-site is followed by zero callers (grep). Cohort/individual
detail adds `cohorts/means/animals` pages (`foundation.ts:694-722`), not the
nutrition rollup. Agent sees aggregate cover days + alert strings
("feed under one day") but cannot learn *how many* head are starving/parched
or the worst tier — the persona's core early-warning signal.

## Gates

- **Exposed: Partial** — tools registered/visible with livestock prerequisite;
  `track_condition` description is informative but no read/alert names it
  (grep: only its own registration), so a text-only agent starting from
  `get_herd_status` (`bcsTrend: steady, too few scores`) gets no hint to start it.
- **Reachable: Pass** — `get_herd_status` has no livestock prerequisite visible
  in foundation table (returns rows only for herds present); mutations gated correctly.
- **Executed: Pass** for reads + start/stop seeding.
- **Effective: Partial** — condition/reserve/freeze truth is real (derived,
  shared helpers); tier granularity missing (BC-02).
- **Observable/recoverable: Partial** — alerts name enabling tools
  (`manage_livestock`, `give_colostrum`, `get_observation`) — BC-01 fixed;
  recovery hint for trends missing (Low).
- **Settled/durable: Pass** (history seam persists; cap 14).
- **Repeatable: Pass.**

Findings → **66-M1 (BC-02)**, **66-L1** (track_condition discoverability).
