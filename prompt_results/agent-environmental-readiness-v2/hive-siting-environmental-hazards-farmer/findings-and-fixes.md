# Findings and fixes — hive-siting environmental hazards (re-audit)

Severity is about the agent's ability to run a consequential 365-day apiary, not code
elegance. Evidence labels: **source-verified** (read in the current checkout),
**committed-artifact** (committed doc/artifact), **historical** (CHANGELOG/lat.md past
change), **runtime-probed** (executed this session). **No runtime probe was run in this
re-audit**; it is a static read of `lat.md`, `README.md`, `src/` and test text.

Verdict **READY-WITH-GAPS**: hazard settlement is live and consequential once a site is
recorded, but the documented placement path does not record it, two hazard kinds are
unreachable after first placement, drift probability is re-rolled per phase, and no
365-day siting counterfactual proves the payoff.

## Summary

| Severity | Carried (F1–F6) | New (N1–N15) |
|---|---|---|
| Critical | 0 | 0 |
| High | 2 (F1, F2) | 1 (N1) |
| Medium | 2 (F3, F4) | 6 (N2–N6, N15) |
| Low | 2 (F5, F6) | 8 (N7–N14) |

Previous findings: **0 resolved, 0 partially resolved, 6 still present.**

## Resolved since previous audit

No previous finding (F1–F6) is resolved. The prompt's three claimed resolutions were
re-checked and do hold, with reachability caveats:

- **source-verified** water-point hazard is scored: `SITING_WATER_HAZARD`
  (`apiary-quality.ts#assessHiveSiting`, `:820-831`), with colony/herd debits applied at
  `bees.ts:1352-1367`. Caveat: `water_point` is not reachable through the documented
  `site` argument (N1).
- **source-verified** drift is site-dependent: `BEE_DRIFT_STANDOFF_M`
  (`bees.ts:196-200`) keys 1,200/450/90 m on placement and `beeDriftExposureFactor`
  (`:203-262`) uses it in the deposition geometry.
- **source-verified** hazard clears on relocation: `manageBeesReposition` writes
  `siteKind: site` (`registry-livestock-bees-actions.ts:1258-1263`), so moving to `yard`
  yields `SITING_OK`. Caveat: the same write makes `stock_route`/`water_point`
  unreachable afterwards (N1).
- **source-verified** the preview formula is now a single helper,
  `driftExposureForPlacement` (`apiary-quality.ts:866-873`), shared by `get_apiary_quality`
  and the observation. This reduces duplication but does not resolve F3: the settled roll
  still uses a different formula.

## Previous findings status

| Id | Severity | Finding | Status against current code |
|---|---|---|---|
| F1 | High | `manage_bees place` never persists `siteKind` | **Still present** |
| F2 | High | No paired hive-siting counterfactual / profit lens | **Still present** |
| F3 | Medium | Two drift-exposure authorities | **Still present** |
| F4 | Medium | Sprayer-route hazard labelled as a stock hazard | **Still present** |
| F5 | Low | `allowed` is always true | **Still present** (and never read) |
| F6 | Low | Neighbour proximity floor hides far neighbours | **Still present** |

## Open findings

### High

#### F1 [High] `manage_bees place` does not derive `siteKind` from `site`

- **Where:** `src/farmbench/tools/livestock/registry-livestock-bees-actions.ts#manageBeesPlace`
  (`:91-293`); seam upsert `:218-225`.
- **Why it matters:** `src/farmbench/engine/bees.ts#createApiarySystem` reads
  `seam?.siteKind` before calling `assessHiveSiting` (`:1181-1190`). `place` writes the seam
  only from `briefing.seam`/`seamFromPlan` and never injects `siteKind: site`; with no
  briefing no seam is written at all, and with an older seam the old `siteKind` survives.
  A plain `place site=spray_adjacent` therefore skips the siting assessment (hazard 0
  except the geometry fallback), and the handler's `data` does not echo a persisted
  `siteKind` (contrast `reposition`, `:1371-1375`).
- **Evidence:** source-verified (both handlers read in full). The existing tests only
  exercise `place` when the caller passes an explicit `siteKind`
  (`tests/unit/engine/apiary-hive-management.test.ts:86-111`, `:176-210`).
- **Fix:** in the seam upsert add `siteKind: site` (create the seam when absent), mirroring
  `manageBeesReposition`'s `targetSeam`; echo `siteKind` in the result data. Add a test that
  `place site=...` alone persists it.

#### F2 [High] No paired hive-siting counterfactual / 365-day profit lens

- **Where:** `src/farmbench/runner/lifecycle-drivers-environmental.ts` lens registry.
- **Why it matters:** the only hive-siting lens is a one-day honey-lot proxy
  (`:975-982`, `lotLens` at `:593-608`), run with `horizonDays = spec.horizonDays ?? 1`
  (`src/farmbench/runner/scenario-library.ts:902`). It never transforms
  `apiarySeams.siteKind` and never runs the apiary system. Neither multi-day lens list has
  an apiary entry: `PAIRED_ENVIRONMENTAL_LENSES` (`:1827-1860`, 365 days via `pairedLens`
  `:459-479`) and `COLD_START_LENSES` (`COLD_START_DRIVER_HORIZON_DAYS = 365`, `:1947`).
  The committed baseline gives this lens the same `carefulHash`,
  `controlHash` and 75,000-cent delta as `beekeeper-coordination-bloom-spray-farmer`
  (`docs/reference/scripted-year-baseline.json:690-707`), so it proves nothing about
  siting.
- **Evidence:** source-verified (registry and proxy specs) + committed-artifact (baseline).
- **Fix:** add a paired lens `hive_site_yard` vs `hive_site_stock_route` that seeds a colony,
  transforms `apiarySeams[].siteKind`, registers in `PAIRED_ENVIRONMENTAL_LENSES` with a
  365-day horizon, and publishes an apiary NAV delta; regenerate the reference artifact
  through the sanctioned script.

#### N1 [High] `stock_route`/`water_point` hazards are unreachable through the documented `site` enum

- **Where:** `src/farmbench/engine/bees.ts:174` (`ApiaryPlacement` = 3 values),
  `:190-194` (`isApiaryPlacement`); `registry-livestock-bees-actions.ts:114-123` (place) and
  `:1236-1242`, `:1258-1263` (reposition); `src/farmbench/engine/state/foundation-seams.ts:117-123`
  (`HIVE_SITE_KINDS` = 5 values).
- **Why it matters:** two parallel site vocabularies exist: `placement` (3 values, drives
  drift standoff and placement factor) and seam `siteKind` (5 values, drives the siting
  hazard). The documented `site` argument can only produce the three placements.
  `stock_route` and `water_point` are reachable only by passing the separate, undocumented
  `siteKind` briefing argument to `place` (`registry-apiary-upkeep.ts:39, 54, 88`) while
  `reposition` overwrites `siteKind` with `site` and can never target them again. Since
  `place` refuses once `placementConfigured === true` (`:107-113`), a colony can only ever
  enter the stock/water hazard on its first configured placement, and an agent following
  the tool description never enters it at all. The quote tool advertises all five kinds
  (`quotes.ts:1176-1183`), so an agent can preview hazards it cannot create.
- **Evidence:** source-verified.
- **Fix:** one vocabulary. Extend `ApiaryPlacement`/`isApiaryPlacement` to all
  `HIVE_SITE_KINDS` (and the invariant at `invariants-livestock.ts:585-586`), or delete the
  duplicate and validate `site` against `HIVE_SITE_KINDS` in both handlers. In
  `reposition`, let an explicit briefing `siteKind` win over `site`. Document the argument
  in the `manage_bees` description.

### Medium

#### F3 [Medium] Two drift-exposure authorities

- **Where:** `src/farmbench/engine/apiary-quality.ts#driftExposureForPlacement`
  (`:866-873`) → `src/farmbench/tools/registry/foundation.ts:888-891` and
  `src/farmbench/engine/observe-views.ts:4358-4361`; settled roll
  `src/farmbench/engine/bees.ts#beeDriftExposureFactor` (`:203-262`) used at `:1196-1208`.
- **Why it matters:** the preview is a proximity-only formula (neighbour distance, 5 km
  decay, 0.2 floor); the roll is geometry + wind + jitter + placement standoff. A siting
  preview can promise low drift while the roll settles high, and vice versa.
  `ApiaryState.driftExposureFactor` is persisted at `bees.ts:1536` but the preview is what
  `get_apiary_quality` publishes.
- **Evidence:** source-verified.
- **Fix:** make the roll consume `siting.driftExposureFactor`, or delete the duplicate and
  document geometry as the only authority; publish the settled value.

#### F4 [Medium] Sprayer-route hazard is labelled as a stock hazard

- **Where:** `src/farmbench/engine/bees.ts:1384-1387` (notice code ternary checks only
  `SITING_WATER_HAZARD`).
- **Why it matters:** `SITING_SPRAYER_ROUTE` emits `HIVE_STOCK_HAZARD`, so the agent sees a
  livestock label for a pesticide-drift hazard and cannot choose the right remedy.
- **Evidence:** source-verified.
- **Fix:** add a distinct `HIVE_SPRAYER_HAZARD` code for `SITING_SPRAYER_ROUTE` (notice
  codes are free strings; the `tool-codes.ts` registry covers tool result codes, not
  notice codes, so no registry entry is required). Add a test per code.

#### N2 [Medium] Drift-exposure probability is rolled per phase, inflating the daily chance ~4×

- **Where:** `src/farmbench/engine/bees.ts:1209-1230` (the `lastDriftExposureOrdinal`
  day guard is latched only inside the successful branch, returned at `:1521-1523`);
  `src/farmbench/engine/tick.ts:83-120` (every system runs every phase);
  `src/farmbench/engine/systems.ts:185-187`; catalog `apiary.json:29` (0.1).
- **Why it matters:** while a spray order stays active across phases, each phase draws an
  independent uniform (the coordinate includes `phase`, `src/farmbench/core/rng.ts:110-123`),
  so the daily exposure probability is `1 - 0.9^4 ≈ 34%`, not 10%. The guard only prevents a
  second hit after the first succeeds.
- **Evidence:** source-verified.
- **Fix:** latch `lastDriftExposureOrdinal = currentDayOrdinal` on every attempt (or draw
  once per colony-day and persist the result). Add a test that four phases equal one
  daily exposure.

#### N3 [Medium] Neighbour distance defaults disagree between preview and settlement

- **Where:** `src/farmbench/engine/bees.ts:1182-1190` (settlement omits the distance when
  no neighbour exists → `assessHiveSiting` default 0 → proximity 1);
  `src/farmbench/engine/apiary-quality.ts:806, 856-864`; `quotes.ts:1178-1182` (quote
  defaults to 5 km → 0.2 floor); `foundation.ts:792-802` (quality preview drops `town` and
  the `waterBody` flag that `nearestSensitiveNeighbour` keeps, `community.ts:1148-1166`).
- **Why it matters:** with no sensitive neighbour, the quote reports `0.25 × 0.2 = 0.05`
  for a stock-route site while settlement applies `0.25 × 1 = 0.25` — a 5× understatement
  of the same hazard. The readout and the settlement also disagree on which neighbours count.
- **Evidence:** source-verified.
- **Fix:** one resolver (e.g. `hiveNeighbourDistanceKm(state)`) shared by settlement, the
  quote and both readouts, with a documented no-neighbour sentinel.

#### N4 [Medium] Siting evidence is not published; the siting alert has no enabling tool

- **Where:** `foundation.ts:839-898` (`apiaryQuality`), `observe.ts:1661-1728`
  (`ApiaryObservation`), `observe-views.ts:4372-4396`, `bees.ts:905-913` (siting alert).
- **Why it matters:** only `assess_hive_siting` exposes the `code`/`note`; the quality
  readout and observation expose scalars with no `siteKind`, so an agent cannot tell which
  hazard it is on or which remedy applies (especially with F4). The siting alert cites
  `requires` but no `enablingTool`, unlike water/mite alerts. The `get_apiary_quality`
  description never mentions siting or drift.
- **Evidence:** source-verified.
- **Fix:** publish `siteKind`, `sitingCode`, `sitingNote` and `neighbourDistanceKm` in the
  projection/observation; add `enablingTool: 'manage_bees action=reposition'` to the alert;
  update the tool description.

#### N5 [Medium] Water authorities diverge; water point is double-signed; water access is caller-declared

- **Where:** `src/farmbench/engine/apiary-quality.ts:660-684`
  (`apiaryGeographyFromLandscape`), `:619-622` (`geographyForageFactor`),
  `:820-831`; `src/farmbench/engine/community.ts:913-952` (`waterSetbackGate`);
  `src/farmbench/engine/water-rights.ts:1494-1532`; `tools/registry/water.ts:592-612`;
  `tools/livestock/registry-apiary-upkeep.ts:42-48`.
- **Why it matters:** `siteKind === 'water_point'` is credited as *zero* water distance
  (best access factor) and debited as a hazard whose size is set by neighbour distance,
  not water distance. `field.distanceToWaterM` (settable through `set_field_setbacks`,
  bounded to 1,000 m) and `waterSetbackGate` are never read by hive siting. `waterCheckPassed`
  is a caller boolean accepted by `place`, so an agent can self-certify water access without
  a trough or the paid stand upkeep.
- **Evidence:** source-verified.
- **Fix:** use `field.distanceToWaterM`/`waterSetbackGate` for the hive water hazard and
  access, reject caller `waterCheckPassed` without a persisted water source, and document
  the two water notions.

#### N6 [Medium] Siting colony-health debit is out-healed by the unconditional recovery

- **Where:** `src/farmbench/engine/bees.ts#updateColony` (`:432-438`), siting debit
  `:1352-1364`; `src/farmbench/engine/bees-mite-constants.ts:4`.
- **Why it matters:** below 100 health and at mite level ≤ 0.5, `updateColony` heals +1/tick;
  the siting debit afterwards is 0.375/tick (stock/water) or 0.09375/tick (sprayer). Net is
  +0.625/tick at a stock-route site, so the colony only loses health at the 100 cap. The
  published 1.5/day cost does not settle. (The honey, forage and value penalties still do.)
- **Evidence:** source-verified; the existing test comments that "base recovery lifts both"
  (`tests/unit/engine/apiary-hive-management.test.ts:197`).
- **Fix:** apply the siting debit inside the health expression (before recovery) or scale it
  above the recovery; pin a test asserting net daily health loss at a hazardous site.

#### N15 [Medium] Pollinator coordination is checked against the hive-linked field, not the sprayed field

- **Where:** `src/farmbench/engine/bees.ts:1191-1196` (`targetFieldId = seam?.fieldId ??
  sprayFieldId`; `coordinated = pollinatorNoticeActive(state, targetFieldId, ...)`);
  `src/farmbench/engine/sprayer-hygiene.ts:771-801` (the notice is filed per sprayed field);
  contrast `src/farmbench/engine/crop-operations.ts:1072-1080` (checks `order.fieldId`).
- **Why it matters:** if hives are linked to field A and the sprayer works field B, a
  beekeeper notice filed for B - the field producing the drift - does not suppress damage or
  the 12-point beekeeper fallout; a notice on A does, even though A is not being sprayed.
- **Evidence:** source-verified.
- **Fix:** check `pollinatorNoticeActive` against `sprayFieldId` (fall back to the seam field
  only when there is no spray order), and add a test with hives on A and spray on B.

### Low

#### F5 [Low] `allowed` is always true (and never read)

- **Where:** `src/farmbench/engine/apiary-quality.ts#assessHiveSiting` (`:810, 822, 834, 845`).
- **Why it matters:** the field promises a gate that does not exist; no caller in
  `src/farmbench` reads it.
- **Evidence:** source-verified.
- **Fix:** rename to `placementPermitted` with a documented free-will policy, or enforce it
  in `manageBeesPlace`/`manageBeesReposition`.

#### F6 [Low] Neighbour proximity floor hides far neighbours

- **Where:** `src/farmbench/engine/apiary-quality.ts#neighbourProximity` (`:856-864`).
- **Why it matters:** any finite distance still pays at least 0.2 of the hazard, and the 5 km
  decay is undocumented in the tool schema. In settlement the nearest-neighbour filter caps
  at 1.5 km (proximity ≥ 0.7), so the floor mainly distorts the quote tool's 5 km default
  (see N3).
- **Evidence:** source-verified.
- **Fix:** publish the decay constant and let the floor be 0 beyond the drift radius
  (`DRIFT_ADJACENT_FARM_MAX_DISTANCE_KM`), or document the floor as intentional.

#### N7 [Low] `assess_hive_siting` surface defects: no `readOnly`, no `siteKind` validation

- **Where:** `src/farmbench/tools/registry/quotes.ts:1164-1196`; `apiary-quality.ts:844-853`;
  `input-schema-fallbacks.json` (`get_apiary_quality` advertises `siteKind`).
- **Why it matters:** the entry omits `readOnly: true`, and the name does not start with
  `get_`, so `isReadOnlyTool` is false (`registry-types.ts:128-134`) and the tool is excluded
  from the reflection phase (`runner/dispatcher.ts:544-562`) where next-day planning happens.
  Unknown `siteKind` strings silently return `SITING_OK`. `get_apiary_quality`'s schema
  advertises `siteKind` although its handler ignores it (`foundation.ts:1144-1156`).
- **Evidence:** source-verified.
- **Fix:** add `readOnly: true`; validate `siteKind` against `HIVE_SITE_KINDS` and return
  `VALIDATION_ERROR` with the allowed list; remove `siteKind` from the quality fallback (or
  honour it).

#### N8 [Low] Siting constants are uncalibrated and unpinned

- **Where:** `apiary-quality.ts#assessHiveSiting` and `#neighbourProximity`; the only apiary
  band is `apiary-surplus-honey` (`src/farmbench/validity/calibration.ts:1170-1177`); no test
  pins a magnitude (closest: `tests/unit/engine/bees-w7-environmental.test.ts:225`, `> 0`).
- **Why it matters:** 0.25/0.2/0.15 hazard shares, 1.5/1.0/0.6/0.375 health per day, the 5 km
  decay and the 0.2 floor are engine literals with no band, no published table and no
  regression test. A silent edit would not be caught.
- **Evidence:** source-verified.
- **Fix:** add `CALIBRATION_BANDS` rows or a named exported constant table plus a test
  pinning every value and the monotonicity in neighbour distance.

#### N9 [Low] `HIVE_SITE_CONSTRAINTS` is a dead duplicate of `HIVE_SITE_KINDS`

- **Where:** `apiary-quality.ts:706-716` vs `state/foundation-seams.ts:117-125`.
- **Why it matters:** two exported five-value vocabularies for the same concept; only
  `HIVE_SITE_KINDS` is consumed (validator and invariant). `HiveSiteConstraint` has no user.
- **Evidence:** source-verified (grep shows only the definition).
- **Fix:** delete `HIVE_SITE_CONSTRAINTS`/`HiveSiteConstraint` and import `HIVE_SITE_KINDS`.

#### N10 [Low] Stale `get_bee_spray_status` schema entry

- **Where:** `src/farmbench/tools/input-schema-fallbacks.json` (tool key
  `get_bee_spray_status`).
- **Why it matters:** no such tool is registered anywhere in `src/` (grep finds only the JSON
  row), so the generated surface carries a phantom tool. It is inert today but misleads a
  schema reader and would validate args for a tool that can never dispatch.
- **Evidence:** source-verified.
- **Fix:** remove the row (or register the tool it was meant to be).

#### N11 [Low] The apiary scenario and the hive-siting persona lens exercise no siting

- **Where:** `src/farmbench/engine/scenario.ts:790` (`apiary: []`);
  `runner/lifecycle-drivers.ts:919-927` (`apiary_season_loop` only inspects);
  `runner/scenario-library.ts:119-125` (`apiary-fortnight`);
  `runner/lifecycle-drivers-environmental.ts:975-982`.
- **Why it matters:** the shipped apiary probe runs 14 days of `manage_bees inspect` on an
  empty apiary, and the persona lens is a one-day lot patch. Nothing in the harness exercises
  placement, relocation or a hazard.
- **Evidence:** source-verified.
- **Fix:** seed colonies in the scenario prelude and add a siting transform to the lens (see
  F2).

#### N12 [Low] Persisted siting/drift factors are unbounded by the invariant hub

- **Where:** `src/farmbench/engine/state/invariants-livestock.ts:566-624`
  (`assertApiaryDepth` checks many fields, not these); writers `bees.ts:1535-1536`.
- **Why it matters:** `sitingHazardFactor`/`driftExposureFactor` are contractually 0..1 but a
  corrupted persisted value (e.g. from a replay or hand-edited state) is not rejected.
- **Evidence:** source-verified.
- **Fix:** bound both to 0..1 in `assertApiaryDepth`.

#### N13 [Low] Siting hazard does not feed neighbour standing or complaints

- **Where:** `src/farmbench/engine/bees.ts:1967-1981` (complaints only from
  `beekeeperHit`, which only the drift roll sets), `:1952-1954` (the "nearest" beekeeper is
  the first in array order, not the nearest).
- **Why it matters:** a hive parked on a stock route beside a beekeeper or water body causes
  no complaint or standing change; only an active spray pass does. The stage-3 question
  "does the sensitive-neighbour result affect standing?" is answered no for siting.
- **Evidence:** source-verified.
- **Fix:** file a bounded complaint when a positive siting hazard persists near a sensitive
  neighbour, or document explicitly that only drift affects standing. Sort neighbours by
  distance before choosing the target.

#### N14 [Low] Move fee takes a caller labour rate that the schema does not expose

- **Where:** `registry-livestock-bees-actions.ts:153-157`, `:1301-1305`;
  `apiary-quality.ts#repositionCost` (`:686-704`); `ledger.ts:664-682`.
- **Why it matters:** a direct/CLI caller can pass `labourRateCentsPerHour: 1` and move hives
  for a cent; `0` makes `postLedgerEntry` throw on a zero-amount entry. Agents cannot express
  the key (it is absent from the fallback schema), so the fee is only protected by schema
  omission, not by the engine. Other apiary labour pricing is state-derived
  (`apiary-quality.ts:250-282`).
- **Evidence:** source-verified.
- **Fix:** derive the rate from owner/worker wages in the handler, and refuse a non-positive
  computed fee before posting.

## Verified working (no fix)

- **source-verified** `driftDepositionFactor` varies with wind speed, bearing and
  distance (`weather.ts:1650-1682`).
- **source-verified** relocation is priced and stresses colonies (`repositionCost`,
  `hiveMoveStress`), and `reposition` persists the new `siteKind`.
- **source-verified** `nearestSensitiveNeighbour` filters to genuinely sensitive neighbours
  inside the per-kind drift radius (`community.ts:1148-1166`).
- **source-verified** `establish` is a real capital purchase with a ledger pair and a
  high-water colony id (`registry-livestock-bees.ts:277-354`).
- **source-verified** water hauling is a priced, idempotent action
  (`registry-livestock-bees-actions.ts:436-562`).
- **source-verified** `waterSetbackGate` and the bounded field setbacks exist and are
  exposed on `get_drift_risk` and `set_field_setbacks` (`community.ts:913-952`,
  `water-rights.ts:1494-1532`, `tools/registry/water.ts:592-612`); they are simply not
  wired to hive siting (N5).
