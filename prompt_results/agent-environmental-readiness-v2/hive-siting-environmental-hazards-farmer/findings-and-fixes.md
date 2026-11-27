# Findings and fixes — hive-siting-environmental-hazards farmer

Original source audit of the current codebase; no live model provider, no source changes. Every section-4 symbol was opened in source and its callers traced across `src/`, `tests/` and `lat.md/`.

## Summary table

| ID | Severity | Finding | Stage |
|---|---|---|---|
| H41-01 | **High** | `assessHiveSiting` and `driftDepositionFactor` are engine-only pure helpers with no tool; site risk is observable only after hives are placed. | 1, 2, 5 |
| H41-02 | Medium-High | Hazard site kinds (`stock_route`, `water_point`) accepted only via undocumented `siteKind` briefing; `reposition` overwrites `siteKind` with safe placement values. | 2, 3, 4 |
| H41-03 | High | No fixed-seed siting/drift driver or counterfactual; consequences reach NAV but no published experiment proves the skill pays. | 7 |
| H41-04 | Medium-High | Drift exposure needs a same-tick active spray order plus seam field and favourable geometry; deposition often zero with no agent-facing estimate. | 5 |
| H41-05 | Medium | Neighbour proximity scales only the sprayer-route hazard; water/stock hazards are fixed constants with no distance gradient. | 3, 6 |
| H41-06 | Medium | Hazard losses are multiplicative with no attributed ledger line; "lethal" siting rarely kills a colony in one year. | 6 |
| H41-07 | Info (works) | Stock/water/sprayer hazards live and applied to health, nectar, value, notices; water hazard represented; move stress/cost real; drift geometry wired. | all |

---

## H41-01 — High — no pre-placement siting score tool

- **Evidence:** `assessHiveSiting` (`src/farmbench/engine/apiary-quality.ts:621-671`) is called only from `createApiarySystem` (`src/farmbench/engine/bees.ts:837-843`); grep across `src/farmbench/tools` finds no registered tool. Observation exposes realized `sitingHazardFactor`/`driftExposureFactor` only after placement (`observe-views.ts:1467-1472`; alert at `bees.ts:655-663`).
- **Why it blocks the scenario:** the persona's first step — score candidate sites against stock routes, water points and sprayer traffic — has no tool output; the agent must commit before learning risk.
- **Fix:** register `assess_hive_siting` (or `manage_bees action:score_site`) returning the full `HiveSitingAssessment` plus `nearestSensitiveNeighbour` id/distance, and add candidate rows to `get_field_status`.

## H41-02 — Medium-High — hazard site kinds hidden from the advertised placement surface

- **Evidence:** `HIVE_SITE_KINDS` includes `stock_route`/`water_point` (`state/foundation-seams.ts:114-121`) and `parseHiveBriefing` accepts them (`registry-apiary-upkeep.ts:34-91`), but `isApiaryPlacement`/`manageBeesPlace`/`manageBeesReposition` restrict `site` to yard/near_bloom/spray_adjacent (`registry-livestock-bees-actions.ts:71-79,1053-1059`). `place` can inherit `siteKind` from the briefing (`:162-169`), while `reposition` overwrites `siteKind: site` (`:1121`). The `manage_bees` description (`tools/livestock/apiary.ts:38-40`) never mentions `siteKind` or hazards.
- **Why it blocks the scenario:** an agent following the tool description cannot deliberately place on (or avoid) a stock/water hazard; relocation semantics differ from initial placement.
- **Fix:** accept all five site kinds in both handlers, document them, and keep `siteKind` consistent.

## H41-03 — High — no profitability evidence for siting skill

- **Evidence:** `runner/lifecycle-drivers.ts:765-772` (inspect-only apiary driver); `docs/reference/scripted-year-baseline.json` mechanic scenarios omit siting; `runner/lifecycle-drivers-environmental.ts:126-154` does not transform apiary placement.
- **Why it blocks the scenario:** consequences reach NAV but no published fixed-seed experiment demonstrates careful siting beats hazardous siting net of move costs.
- **Fix:** add `hive_siting` driver/counterfactual and a reference mechanic scenario.

## H41-04 — Medium-High — drift reachability and observability

- **Evidence:** `driftDepositionFactor` returns 0 inside the buffer, for >60° misalignment, or at zero distance (`weather.ts:1219-1249`); the tick multiplies `spray_drift_exposure_probability 0.1` by deposition × `siting.driftExposureFactor` and requires an active spray order, seam field, spray-adjacent/sprayer-route site and no pollinator notice (`bees.ts:849-895`). No tool exposes the factor; deposition is not persisted.
- **Why it blocks the scenario:** a bee-only agent sees no drift consequence and cannot estimate risk at a sprayer site.
- **Fix:** register a `get_drift_risk` tool and persist `lastDriftDeposition`/`lastDriftRollDay` in observation.

## H41-05 — Medium — neighbour proximity only partially modeled

- **Evidence:** `nearestSensitiveNeighbour` (`community.ts:330-347`) is passed to `assessHiveSiting` (`bees.ts:835-843`) and used only in the spray_adjacent proximity calculation (`apiary-quality.ts:625-628,651-660`); stock_route/water_point use fixed hazard factors (`:629-650`).
- **Why it blocks the scenario:** scoring against sensitive neighbours holds only for sprayer sites.
- **Fix:** extend `assessHiveSiting` with water/route distance and neighbour distance for all hazard codes.

## H41-06 — Medium — unattributed and sub-lethal hazard cost

- **Evidence:** hazards multiply nectar/value/forage (`bees.ts:952-972,1167-1173`) with no losses ledger line; per-tick health debits are small (0.375/day sprayer, 1.5/day stock/water ÷4) versus 100 starting health (`:988-1000`).
- **Why it blocks the scenario:** the agent cannot compare hazard cost with `repositionCost`, and "lethal" is mostly value dilution in a one-year run.
- **Fix:** post an attributed siting/drift loss entry and add a distance gradient so relocation yields measurable improvement.

## H41-07 — Info (verified working, no fix required)

- Stock/water/sprayer assessments and tick application (`apiary-quality.ts:560-671`; `bees.ts:836-1018,1155-1173`); water hazard represented; `nearestSensitiveNeighbour` wired (`:835-843`); `hiveMoveStress`/`repositionCost`/stand-plan gating functional (`bees.ts:410-434`; `registry-livestock-bees-actions.ts:50-233,1039-1164`; `registry-apiary-upkeep.ts:114-149`); drift geometry consulted (`:849-907`); observation fields exposed (`observe-views.ts:1467-1472`).

## Resolved since the prior audit

- Prior "water-point hazard not represented" gap: `SITING_WATER_HAZARD` live at `apiary-quality.ts:640-650`, applied at `bees.ts:988-1018`.
- Prior "drift deposition not wired" concern: `driftDepositionFactor` consulted at `bees.ts:856-866` with geometry from `weather.ts:1219-1263`.
- Prior "siting scores cosmetic" concern: `sitingHazardFactor` multiplies nectar, forage and hive value at `bees.ts:952-972,1167-1173`.

## Recommended fix order

1. **H41-01, H41-03** — expose pre-placement scoring and publish the driver/counterfactual.
2. **H41-02** — make hazard site kinds first-class in `place`/`reposition` and docs.
3. **H41-04, H41-05** — make drift and neighbour risk observable and distance-sensitive.
4. **H41-06** — attribute hazard losses and strengthen per-tick consequences.
