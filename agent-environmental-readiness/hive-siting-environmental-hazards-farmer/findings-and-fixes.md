# Findings and fixes — hive-siting environmental-hazards farmer

Severity-ranked findings from a source-verified audit of the hive-siting hazard loop. Every section-4 symbol was opened in source and its callers traced across `src/` and `tests/`, including dispatcher routes, apiary seams, work orders and settlement. The intended fixed-seed dispatcher/driver probe could not run because this environment injects `EIO reading ...` failures on `src/**` for every available `bun` binary; no live model provider was used. Profit findings rest on the committed `docs/reference/scripted-year-baseline.json`. Cross-references point to the stage documents in this folder.

## Summary table

| ID | Severity | Finding | Stage |
|---|---|---|---|
| F-01 | **Critical** | `updateColony` +1 health/tick masks the −0.375/tick stock/water penalty and the −5 drift hit; lethal sites converge to 100% health, so honey and NAV are unchanged. | 2, 5, 6 |
| F-02 | **Critical** | No tool or schema exposes `assessHiveSiting`, `siteKind` or drift exposure; `get_apiary_quality` omits them and `siteKind` is absent from the generated tool schema, so the agent cannot score or select hazardous sites. | 1, 2, 3, 4 |
| F-03 | **High** | `SITING_SPRAYER_ROUTE` is computed but inert; a duplicate flat roll is the only live sprayer harm. | 2, 4, 5 |
| F-04 | **High** | `driftDepositionFactor` never applies to hives (crop spray only); `driftSetbackDistanceM` has zero callers. | 5 |
| F-05 | **High** | `manage_bees place/reposition` reject hazardous `site` values and `reposition` only upserts the seam when a briefing is supplied, so relocating to a safe `site` can leave `SITING_STOCK_HAZARD` active. | 4 |
| F-06 | Medium-High | `herdHealthPerDay` from the siting score is dead (hardcoded 0.25/tick used instead); the hazard is gated on `stockedHerds.length > 0`, so a honey-only apiary never suffers it. | 2, 3 |
| F-07 | Medium-High | Water-point risk is a categorical label aliased to stock routes; `waterDistanceKm` is only an advisory-report argument and `waterCheckPassed` is stamped true unconditionally. | 3 |
| F-08 | Medium | `nearestSensitiveNeighbour` is live for spray/complaints but never affects hive siting; apiary drift standing fallout ignores distance. | 3, 5 |
| F-09 | Medium | Drift is keyed on any active spray work order anywhere, not the apiary's field — no spatial link. | 5 |
| F-10 | **Critical** | No fixed seed is profitable; the `apiary_season_loop` driver is an inspect-only stub and the reference script contains no bee calls; no siting counterfactual exists. | 7 |
| F-11 | Info (works) | `assessHiveSiting` computation and notice, `place`/`reposition`/`hiveMoveStress` real state + ledger effects, apiary seam, health→honey→NAV channels, graded honey harvest and cash sale, 1460-tick clock, dual-basis scoring. | all |

---

## F-01 — Critical — base health recovery neutralizes every siting/drift penalty

- **Evidence:** `updateColony` (`src/farmbench/engine/bees.ts:183-207`) sets `healthPct = Math.min(100, colony.healthPct + 1)` when `miteLevel <= 0.5` (`:201-206`); mite growth is `miteGrowth * (1 - healthPct/100)` (`:197-200`), so a colony at 100 never accrues mites and recovers every tick. The apiary tick debits `siting.colonyHealthPerDay / 4 = 0.375` (`bees.ts:786`) after `updateColony` (`:744`), and drift debits `spray_drift_health_loss_points = 5` at most once/day with `p = 0.1` (`bees.ts:687-707,761-768`; `catalog/data/apiary/apiary.json`). At 100 health the tick ends at 99.625 and the next tick returns to 100; a −5 drift blip recovers in ~5 ticks. Honey (`honeyKg`, `:191-196`) and hive NAV (`valueCents`, `:935-940`) are both multiplicative in health.
- **Effect:** the single-tick deficit asserted by `tests/unit/engine/apiary-hive-management.test.ts:175-180` disappears over a season; a lethal `stock_route`/`water_point` or `spray_adjacent` site is worth essentially the same honey and NAV as a safe one. This is the persona's whole edge.
- **Fix:** make the penalty durable — either reduce/bound the unconditional `+1/tick` recovery (`bees.ts:201-206`) to a net-of-hazard daily curve, or raise `colonyHealthPerDay` (`apiary-quality.ts:369`) and make mite growth independent of full health. Persist a `sitingHealthPenalty`/`driftExposureFactor` on the apiary entry and fold it directly into `nectarFlow` (`bees.ts:744-753`) and `valueCents` (`:935-940`). Add a 90-day seeded counterfactual: hazardous vs safe site must differ in honey, health and terminal NAV. [[lat.md/livestock#Apiary]]

## F-02 — Critical — siting score and `siteKind` are not exposed through the tool surface

- **Evidence:** `assessHiveSiting` (`apiary-quality.ts:364-390`) has one production caller (`bees.ts:780`) and no tool returns its output. `apiaryQuality` (`tools/registry/foundation.ts:382-427,574-580`) omits `siteKind`, siting code, per-day hazards and drift exposure. `apiaryAlerts` (`bees.ts:513-590`, wired at `observe.ts:959`) has no siting/drift branch. `siteKind` is accepted by `parseHiveBriefing` (`registry-apiary-upkeep.ts:37,52,86`) but is absent from `tools.manage_bees` in `input-schema-fallbacks.json` and from `COMMON_TOOL_ARG_KEYS` (`input-schema-fallbacks.ts:115-237`); generated `inputSchema` is closed (`registry.ts:233-247,376-390`) while the dispatch validator's broad `VALIDATION_ARG_KEYS` tolerates it (`registry.ts:294-303`). [[lat.md/tool-domains#Schema fallbacks]]
- **Effect:** a native tool-caller cannot advertise or pass the exact argument that selects a hazardous/safe site and cannot read any score; a text caller could smuggle it through the permissive validator but has no way to discover it. The agent cannot perform the persona's scoring step.
- **Fix:** add `siteKind`, siting code, `colonyHealthPerDay`, `herdHealthPerDay`, `driftExposureLastDay` and neighbour distance to `apiaryQuality` and `manage_bees inspect`; add `sitingAlerts()`/`driftAlerts()` to `buildObservation` (`observe.ts:940-969`) with `enablingTool: 'manage_bees'`, `action: 'reposition'`; add `siteKind`/`waterCheckPassed` to `COMMON_TOOL_ARG_KEYS` and regenerate the JSON; add a dispatch validation test for `manage_bees` with `siteKind`.

## F-03 — High — `SITING_SPRAYER_ROUTE` is inert; duplicate drift mechanics

- **Evidence:** `assessHiveSiting` returns `SITING_SPRAYER_ROUTE` with `colonyHealthPerDay: 0`, `herdHealthPerDay: 0` (`apiary-quality.ts:374-381`); `createApiarySystem` branches only on `SITING_STOCK_HAZARD` (`bees.ts:781`). Real sprayer harm comes from a separate gate on `entry.placement === 'spray_adjacent'` plus any active spray order (`bees.ts:687-707`).
- **Effect:** scoring a site as a sprayer route has zero consequence; two inconsistent models coexist.
- **Fix:** give `SITING_SPRAYER_ROUTE` a real `colonyHealthPerDay` and a branch in `createApiarySystem`, then replace the duplicate flat roll with the score-driven cost; delete the inert branch if the score is dropped. Add a test that `spray_adjacent` scored sites lose honey/health relative to `yard`.

## F-04 — High — spatial drift helpers are not used by the apiary

- **Evidence:** `driftDepositionFactor` (`weather.ts:803-833`) is called only by `crop-interventions.ts:25,261` and `crop-operations.ts:63,586`; `driftSetbackDistanceM` (`weather.ts:836-847`) has no callers anywhere in `src/`. `bees.ts` imports neither. [[lat.md/weather#Field weather]]
- **Effect:** apiary drift ignores wind speed/direction, downwind alignment, distance decay and the label setback, contradicting [[lat.md/weather#Field weather]] and the compliance setback model in [[lat.md/compliance-trade#Application label checks]].
- **Fix:** import both helpers into `bees.ts`, compute the apiary deposition factor from the actual spray work order's source field (`fieldLocationFromId`) and current wind, return zero inside the wind-scaled setback, and drive a seeded exposure roll from that factor. Wire the same factor into `SITING_SPRAYER_ROUTE` (F-03) and expose it via `get_apiary_quality`.

## F-05 — High — placement vocabulary split and seam not cleared on relocation

- **Evidence:** `isApiaryPlacement` allows only `yard`/`near_bloom`/`spray_adjacent` (`registry-livestock-bees-actions.ts:62-70,1002-1007`), so `stock_route`/`water_point` cannot be selected via `site`. `siteKind` is the separate seam field (`registry-apiary-upkeep.ts:37,52,86`; `foundation-seams.ts:114-122`). `manageBeesReposition` upserts the seam only when `briefing.seam !== undefined` (`registry-livestock-bees-actions.ts:1062-1080`), so a move with a new `site` but no `siteKind` preserves the old hazardous `siteKind` and `createApiarySystem` keeps charging it (`bees.ts:779-800`). Bare moves are charged 3 health as "unplanned" (`:1020-1025`).
- **Fix:** always overwrite `siteKind` on relocation (map `site` to a safe kind by default) and test that moving from `stock_route` to `yard` removes the next-tick `HIVE_STOCK_HAZARD` notice; make hazardous `site`s first-class or document `siteKind` as the sole selector; skip move stress when `site`/`siteKind` is unchanged.

## F-06 — Medium-High — `herdHealthPerDay` dead; hazard gated on livestock

- **Evidence:** `assessHiveSiting` returns `herdHealthPerDay: 1` (`apiary-quality.ts:370`); no caller reads it. The herd debit is hardcoded `0.25`/tick at `bees.ts:1056-1066`. The siting call itself is inside `if (seam?.siteKind !== undefined && stockedHerds.length > 0)` (`bees.ts:779`).
- **Effect:** the score's advertised herd cost is wrong, and a honey-only apiary (the persona) never incurs stock/water hazards even with `siteKind: 'stock_route'`.
- **Fix:** apply `siting.herdHealthPerDay`; decide and document whether honey-only apiaries should suffer the hazard (drop the `stockedHerds.length > 0` gate if yes); add a test with no herds that still applies the hazard if intended.

## F-07 — Medium-High — water-point risk is a label, not proximity

- **Evidence:** `apiary-quality.ts:365` aliases `water_point` into `SITING_STOCK_HAZARD` with the same numbers as `stock_route`; `HIVE_SITE_KINDS` (`foundation-seams.ts:114-122`) lists it, but there is no water-point world state. `geographyForageFactor` (`apiary-quality.ts:288-314`) models `waterDistanceKm` only as a caller-supplied argument in the advisory `forage` report (`registry-livestock-bees-actions.ts:1323-1328`, defaults 0.5/0.3), never derived from state or applied to a colony. `parseHiveBriefing` accepts `waterCheckPassed` as a free boolean (`registry-apiary-upkeep.ts:40-46,89`) and `stand_upkeep` writes it `true` unconditionally (`:383,421`).
- **Fix:** add a water-point catalog/state source; derive distance and give `water_point` its own siting code and risk; make `waterCheckPassed` a seeded check that can fail and gate placement; add tests that near-water sites score differently and that a failed water check is consequential.

## F-08 — Medium — sensitive neighbours do not affect hive siting

- **Evidence:** `nearestSensitiveNeighbour` (`community.ts:234-250`) is used by `applyCommunityComplaintEvents` (`:313-318`), `livestock-husbandry.ts:16,1096` and spray setback checks (`tools/work-order-label-checks.ts:12,128,296`), never by `bees.ts` or `assessHiveSiting` (which takes only a string, `apiary-quality.ts:364`). Apiary drift fallout is applied to every beekeeper neighbour (`bees.ts:1071-1075`), ignoring distance even though `driftComplaintRisk` (`community.ts:~210-230`) weights it.
- **Fix:** pass state/neighbours into the siting score and add a proximity term; route fallout through `nearestSensitiveNeighbour`; surface neighbours in `get_apiary_quality`/alerts; test that two sites differing only in neighbour distance score differently. [[lat.md/community-welfare#Community standing]]

## F-09 — Medium — drift is not tied to the apiary's field

- **Evidence:** the gate is `state.workOrders.some(order => order.operation === 'spray' && ...)` (`bees.ts:628-634`); the apiary seam `fieldId` is read for bloom (`bees.ts:716-736`) but never for drift geometry. A distant spray can poison hives; a nearby unscheduled spray cannot.
- **Fix:** require a spray work order whose `fieldId` is the apiary seam's field or within a computed setback radius; use `driftDepositionFactor` (F-04) with that source field. Add a test that a spray on a far field does not affect a sheltered apiary.

## F-10 — Critical — no profitable seed, inspect-only apiary driver, no counterfactual

- **Evidence:** `docs/reference/scripted-year-baseline.json`: profitCents −5,634,594 / −5,100,325 / −4,928,778 (seeds 1/2/3), all `profitable: false`, one harvested crop lot; `README.md:3-7` and [[lat.md/validity-evidence#Baselines]] confirm no enforced profitability floor. `src/farmbench/runner/scripted.ts` has no bee/apiary/honey calls. `apiary_season_loop` dispatches only `manage_bees action:inspect` (`lifecycle-drivers.ts:605-612`) though a band exists (`:229`). No siting hazard counterfactual exists; `tests/unit/engine/apiary-hive-management.test.ts:155-213` is single-tick.
- **Fix:** after F-01–F-05, add a `hive_siting_response` driver that establishes, scores, places, relocates, harvests and sells honey and publish its band; add a hazardous-vs-safe NAV/honey counterfactual; rebalance fixed costs/yields and enforce a profitability floor in `scripts/check-reference-year.ts` (a product/data decision, not arbitrary constants). Verify with `--seed 1` when runtime is available. [[lat.md/validity#Calibration and performance]]

## F-11 — Info (verified working, no fix required)

- `assessHiveSiting` computes all three codes with non-zero stock/water values (`apiary-quality.ts:364-390`) and the apiary tick applies a stock/water health debit plus a `HIVE_STOCK_HAZARD` notice (`bees.ts:779-800`); unit tested at `apiary-hive-management.test.ts:155-213`.
- `manage_bees` registers and routes `place`/`reposition`/`plan_move`/`stand_upkeep`/`harvest` through real handlers (`apiary.ts:28-42`; `registry-livestock-bees.ts:28-90`); placement, apiary seams and ledger postings are real state mutations (`registry-livestock-bees-actions.ts:55-143,995-1103`; `registry-apiary-upkeep.ts:95-112,312-431`).
- `hiveMoveStress` and `repositionCost` are real and settled (`bees.ts:319-342`; `apiary-quality.ts:317`; `bees-actions.ts:94-118,1021-1050`).
- Health/population genuinely feed honey and hive NAV (`bees.ts:191-196,935-940`); graded honey harvest mints a lot and posts a balanced ledger (`registry-apiary-harvest.ts:160-267`); `sell_product honey_extracted` uses state-owned grade (`registry-livestock-sales.ts:224-228,466,698`).
- Four-phase/365-day clock (1460 ticks), dual-basis scoring and conditional apiary system wiring (`systems.ts:16,128,167-168`; [[lat.md/architecture#Rulesets and comparability]]).

## Recommended fix order

1. **F-01** — stop `+1/tick` recovery from erasing siting/drift damage (F-02 is equally blocking for perception, so land them together): until a lethal site costs honey/NAV and the agent can see/select it, no downstream fix has a payoff.
2. **F-02** — expose the siting score, `siteKind` and drift exposure through `get_apiary_quality`, `buildObservation` alerts and the generated tool schema so the persona can score and act.
3. **F-03, F-04** — collapse the two sprayer mechanics into one score-driven cost and route apiary drift through `driftDepositionFactor`/`driftSetbackDistanceM`; delete the dead `driftSetbackDistanceM` duplication by wiring it.
4. **F-05** — make relocation actually clear the hazard seam and make hazardous sites selectable; add a move-clears-hazard test.
5. **F-06, F-07, F-08, F-09** — correct herd accounting, add real water-point proximity and a seeded water check, connect sensitive neighbours to siting, and tie drift to the apiary's field.
6. **F-10** — add a siting-response lifecycle driver and hazardous-vs-safe counterfactual, then rebalance economics and enforce a profitability floor; verify a hazard-aware agent beats a naive one on seed 1 once runtime probes are available.
