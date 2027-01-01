# Findings and fixes

Re-derived on 2026-12-28 from the current tree for
`prompts/plan-prompt/animals-10-fish-pond.md`.

Method: source-first static verification; evidence class `source-verified` only
(no runtime probe). Economic numbers are `source-derived arithmetic`.

Ranking: **Critical** = core-loop blocker, state corruption, harness crash or
money mint; **High** = advertised capability dead, materially misleading or
economically exploitable; **Medium** = partial mechanic, hidden state or
material agent friction; **Low** = localized schema/document/helper drift.

There are **no Critical findings** in the current tree. The previously reported
180¢/lb premise does not exist in current source. The last-pass FP-01
(no pond drought behaviour), the 60–330 season window, 120-day growth, 0.005
daily mortality and the A/B/C grade multipliers are present; grade C is
saleable at 0.85 (see F-12 for the stale doc).

---

## F-01 — High — Scheduler completes a fish harvest order before the pond handler can use it

- **Where**
  - `src/farmbench/engine/animal-enterprises.ts#harvestFishPond` requires
    `order.status === 'active'`.
  - `src/farmbench/engine/animal-enterprises.ts#createFishHarvestWorkOrder`
    creates a normal `harvest` work order (`effectData.kind='harvest_crop'`,
    `cropId='fish'`).
  - `src/farmbench/engine/scheduler/index.ts#runScheduler` advances active
    work orders and marks them `complete`;
    `isFishHarvest` only skips crop settlement, not status completion.
- **Finding**
  The work order is a scheduler order. If the agent creates and activates it,
  then ends the phase, the scheduler will advance/complete it. A later
  `harvest_fish_pond` call then fails with `WORK_ORDER_NOT_ACTIVE`; the
  scheduler does not harvest the pond. The loop only succeeds if activate and
  harvest happen in the same phase (or the agent re-books a new order). This is
  a fragile, hidden-timing requirement for a core lifecycle step.
- **Evidence class** — source-verified.
- **Exact fix**
  In `harvestFishPond`, accept a completed fish harvest work order for the same
  pond/field when its `effectData.cropId === 'fish'` and the pond is still
  stocked; or, in `src/farmbench/engine/scheduler/index.ts`, skip status
  progression for fish harvest orders (treat them as a marker only). Keep
  `WORK_ORDER_REQUIRED` for a missing order and `WORK_ORDER_NOT_ACTIVE` for an
  unrelated/other-field order.
- **Positive regression** — build and stock a 1-acre pond, grow 120 days,
  create and activate a fish harvest order, advance one full day (scheduler
  completes the order), then call `harvest_fish_pond` with that order: returns
  `OK`, creates a `fish` lot, and marks the order complete.
- **Negative regression** — call `harvest_fish_pond` with an active order for a
  different field: still refused `WORK_ORDER_NOT_ACTIVE`; call with no order:
  `WORK_ORDER_REQUIRED`.

---

## F-02 — Medium — Pre-build siting preview says buildable on leased land that build refuses

- **Where** `src/farmbench/tools/registry/w3-read-tools.ts#aquacultureForField`,
  `src/farmbench/engine/animal-enterprises.ts#fishPondFieldBuildBlock`,
  `src/farmbench/engine/animal-enterprises.ts#buildFishPond`.
- **Finding** `fishPondFieldBuildBlock` checks enterprise use, standing crop,
  perennial block, protected/pasture/intercrop and pending work, but not parcel
  tenure. `buildFishPond` separately refuses a non-owned parcel with
  `FIELD_NOT_OWNED`. On the standard opening, the only field (F-001) is leased,
  so `aquacultureForField` reports `pondBuildable: true` while build fails.
  This hides a mandatory prerequisite (`buy_land`) from the siting preview.
- **Evidence class** — source-verified.
- **Exact fix** Move the `parcel.tenure !== 'owned'` test into
  `fishPondFieldBuildBlock` (returning `{ reason: 'field is leased', enablingTool: 'buy_land' }`)
  so both the preview and `buildFishPond` read one gate.
- **Positive regression** — `aquacultureForField` on the opening leased field
  returns `pondBuildable: false`, `pondBuildBlocker.enablingTool: 'buy_land'`.
- **Negative regression** — after buying the parcel, the same preview reports
  `pondBuildable: true` and `buildFishPond` succeeds.

---

## F-03 — Medium — No pond siting setback or runoff-contamination gate

- **Where** `src/farmbench/engine/animal-enterprises.ts#fishPondFieldBuildBlock`,
  `src/farmbench/engine/community.ts#waterSetbackGate`,
  `src/farmbench/engine/community.ts#WATER_SETBACK_MIN_DISTANCE_M`,
  `src/farmbench/engine/soil.ts` (no pond runoff reader).
- **Finding** The brief's worst siting conditions include contamination from
  field runoff and a stagnant/fouled pond. The exported 30 m water setback
  constant and `waterSetbackGate` are spray-only (`enablingTool: 'spray_field'`);
  `buildFishPond` has no water-body setback, no runoff risk, and no
  contamination/siltation variable. Pond water can be supplied only from
  weather stress/wells/rights, not from adjacent land use.
- **Evidence class** — source-verified.
- **Exact fix** Add a pond siting gate in `buildFishPond` /
  `fishPondFieldBuildBlock` using `waterSetbackGate` with pond-specific enabling
  text (`buy_land` / `get_field_status`). If runoff is in scope, add a persisted
  `contaminationPct` fed by `runoffForField`/adjacent managed parcels and
  include it in pond health/mortality, otherwise document the explicit safe
  exclusion in the siting readout.
- **Positive regression** — a field within 30 m of the water-body neighbour is
  reported not buildable and build refuses with `WATER_SETBACK_VIOLATION`.
- **Negative regression** — a field at ≥30 m builds successfully; its siting
  preview names `WATER_SETBACK_MIN_DISTANCE_M` and the water demand.

---

## F-04 — Medium — Harvest residue is persisted but has no disposal, nutrient or observation path

- **Where** `src/farmbench/engine/animal-enterprises.ts#harvestFishPond`
  (`residueLb: Math.round(surviving * 0.1)`),
  `src/farmbench/engine/state/invariants-extra.ts#assertExpansionState`
  (only validation), `src/farmbench/engine/observe.ts#PondObservation` (absent).
- **Finding** `residueLb` is written on harvest and validated as non-negative, but
  no reader, tool, observation or nutrient/soil path consumes it. It is not
  disclosed in `fishPondStatus` or `PondObservation`, and there is no once-only
  disposal/nutrient credit or setback rule. The brief's "real, persisted
  disposal or nutrient path ... or an explicit safe exclusion" is therefore only
  a private code comment; an agent cannot observe or use it.
- **Evidence class** — source-verified.
- **Exact fix** Publish `residueLb` in `fishPondStatus` and `PondObservation`
  (with an enabling tool), then either add a bounded "digest pond residue" action
  that applies a once-keyed organic amendment through the shared setback/once
  rules, or explicitly mark it `advisory`/`safe exclusion` in the observation.
- **Positive regression** — after harvest, `get_fish_pond_status` exposes
  `residueLb > 0`; the disposal tool clears it and posts a single credit/cost.
- **Negative regression** — a second disposal on the same pond-year is refused
  without a second posting; a pond with no harvest has no residue row.

---

## F-05 — Medium — Selling a pond structure can silently delete live fish

- **Where** `src/farmbench/tools/registry/structures.ts#sellStructure`
  (`sell_structure`), `src/farmbench/tools/registry/structures.ts#structureInUse`.
- **Finding** `structureInUse` checks perennial blocks, processing/post-harvest
  lines, stored inventory, fuel deliveries and other structures, but not a
  stocked fish pond. `sell_structure` then removes the linked pond (and its
  `fingerlings`) from `extendedSystems.aquaculture` with no disposal, no fish
  loss ledger, and no refusal. The pond is sold at its structure value, so an
  agent can destroy live stock unintentionally.
- **Evidence class** — source-verified.
- **Exact fix** In `structureInUse`, when the matched pond has
  `pond.fingerlings !== undefined`, return `inUse: true` with
  `reason: 'pond is stocked'` and `enablingTool: 'harvest_fish_pond'`; or
  explicitly settle mortality on the fish when the structure sale is allowed.
- **Positive regression** — a stocked pond's structure sale is refused with
  `PRECONDITION_FAILED` and enabling tool `harvest_fish_pond`; a harvested
  (empty) pond can be sold.
- **Negative regression** — selling an empty pond removes the pond and does not
  touch a neighbouring pond's fish.

---

## F-06 — Medium — Unsound fish lots have no recovery/disposal path; one blocked lot can refuse the whole sale

- **Where** `src/farmbench/engine/animal-enterprises.ts#sellFish`,
  `src/farmbench/engine/food-safety.ts#lotConsumptionBlock`,
  `src/farmbench/engine/animal-enterprises.ts#fishLotConsumptionBlock`.
- **Finding** Grade C is correctly saleable at 0.85. However, an unsound,
  quarantined, held or refusal-stamped fish lot is refused at the only fish
  outlet, and no fish-lot disposal tool exists (only residue-failed lots have
  `dispose_residue_failed_lot`). Worse, `sellFish` returns on the first blocked
  lot and refuses the entire sale, even when a later fish lot is clean; a
  `grade:'dead'` lot also triggers an all-or-nothing `DEAD_FISH_NOT_SALEABLE`.
  This is a hard stop (no cash mint), but there is no lawful recovery path for
  the unsound fish.
- **Evidence class** — source-verified.
- **Exact fix** Have `sellFish` skip blocked lots (selling the clean quantity
  up to `quantityLb`) and return the first block only when no sellable lot
  remains; add a fish-lot disposal action (or route through the shared
  `dispose_residue_failed_lot`-style paid write-off) with a once key.
- **Positive regression** — two fish lots, one clean and one quarantined: selling
  the clean quantity succeeds; the blocked lot reports `UNSOUND_LOT` with its
  disposal/enabling tool.
- **Negative regression** — no fish lot is ever sold above its persisted grade
  multiplier, and a refused lot pays zero cash.

---

## F-07 — Medium — No named pond disease model; pressure and treatment are heuristic

- **Where** `src/farmbench/engine/animal-enterprises.ts#pondDiseasePressure`,
  `src/farmbench/engine/animal-enterprises.ts#treatFishPond`,
  `src/farmbench/engine/animal-enterprises.ts#advanceAquacultureNight`.
- **Finding** `diseasePressurePct` is derived from health/survival/oxygen plus a
  shared-water count; there is no pathogen identity, incubation, transmission
  curve or treatment withdrawal. `treatFishPond` is a flat -50 pressure and +5
  health for 1,200¢. The brief's "disease failure" is reproducible only as a
  numeric pressure, not a named disease.
- **Evidence class** — source-verified.
- **Exact fix** Add a persisted named-disease state (pathogen, severity, days
  remaining) and route it through `advanceAquacultureNight`; or explicitly
  document this as an aggregate pressure model in the pond observation and
  status readout and rename the alert/field accordingly.
- **Positive regression** — an infected pond exposes the pathogen, severity and
  treatment window; a treated pond clears the named episode after the published
  period and does not silently recover.
- **Negative regression** — an untreated pond fails treatment/mortality gates
  and cannot have its state cleared by a caller label.

---

## F-08 — Medium — Economic entry and payback make a 365-day fish-only run capital-heavy

- **Where** `src/farmbench/engine/animal-enterprises.ts#POND_CAPITAL_CENTS_PER_ACRE`,
  `#buildFishPond` (`Math.abs(acres - field.acres) > 1e-6`),
  `src/farmbench/catalog/data/parcels.json`,
  `src/farmbench/engine/scenario.ts#STARTING_CASH_CENTS`.
- **Finding** A pond must cover the entire field. The cheapest shipped parcel is
  35 acres: 14,000,000¢ pond capital plus 6,300,000¢ land (+2% closing). Standard
  opening cash is 10,000,000¢ and the operating-line cap is 5,000,000¢; land can
  be financed at 80% LTV but the pond still needs collateral borrowing. Source
  arithmetic gives a +59,900¢/acre operating margin in the ideal cared-for
  case (see verification.md), so pond-capital payback is multi-year. The brief's
  "fixed-seed 365-day fish year" cannot be cleanly evaluated as a standalone
  profitable enterprise.
- **Evidence class** — source-verified constants; source-derived arithmetic.
- **Exact fix** Publish a per-pond economics/NAV readout (capital, variable cost,
  expected survival and payback) in `get_fish_pond_status`; consider a partial-
  field or smaller starter pond (with a pond reserved-acres seam) or encode an
  explicit multi-year investment policy. Do not change the 400,000¢/acre or
  500¢/lb constants without a calibration decision.
- **Positive regression** — `get_fish_pond_status` reports the per-acre capital,
  variable cost and estimated payback; a 1-acre stocked pond's operating margin
  is computed from the same constants.
- **Negative regression** — a purchase/build path cannot silently build a
  35-acre pond from insufficient cash without an explicit borrowing/payment path
  and must report `INSUFFICIENT_FUNDS`/`LOAN_LIMIT_EXCEEDED`.

---

## F-09 — Medium — Pond care never reserves worker capacity or writes a care ledger

- **Where** `src/farmbench/engine/animal-enterprises.ts#careForFishPond`,
  `src/farmbench/engine/care.ts#recordCareTask`, `#CARE_TASK_SPECS`.
- **Finding** `careForFishPond` checks that any worker is available (or the owner
  is under 90 fatigue) but does not reserve hours or record a care task. With 20
  ponds, one available worker can care every pond in a single phase with no
  capacity charge, and no care ledger/diagnostic is persisted. The
  `CARE_TASK_SPECS.pond` entry exists but is unused by this handler.
- **Evidence class** — source-verified.
- **Exact fix** Route pond care through the existing capacity seam (e.g., a
  pond-scoped care ledger or `recordCareTask` with an explicit resource id) and
  reserve the 1 hour from `CARE_TASK_SPECS.pond`; owner care should debit owner
  hours/fatigue rather than only check fatigue.
- **Positive regression** — once the phase/crew budget is exhausted, a further
  pond care returns a capacity refusal with the enabling tool; a successful care
  persists a task record and charges 500¢ once.
- **Negative regression** — repeating care on the same pond/day returns
  `ALREADY_CARED` without a second charge.

---

## F-10 — Low — `manage_fish_pond` schema omits `points` and advertises unrelated ignored keys

- **Where** `src/farmbench/tools/registry/crop-animal-expansion.ts`
  (`manage_fish_pond`), `src/farmbench/tools/input-schema-fallbacks.json`
  (`manage_fish_pond: ['action', 'pondId', 'ration']`).
- **Finding** The repair path accepts an optional `points` argument
  (`numberArg(asRecord(args), 'points', 0)`), but the provider schema does not
  declare it and dispatch validation rejects it as an additional property.
  Meanwhile the schema advertises unrelated keys (`waterCheckPassed`,
  `mortalityRate`, `buffer`, `conditions`, `structure_id`, etc.) that the
  handler ignores.
- **Evidence class** — source-verified (schema introspection).
- **Exact fix** Add `points` to the `manage_fish_pond` schema and
  `TOOL_ARG_KEYS_BY_NAME`; remove unrelated keys from the generated schema
  (or add an explicit hand-written closed schema).
- **Positive regression** — `manage_fish_pond {action:'repair', pondId, points:3}`
  validates, restores 3 points and charges 3× the per-point rate.
- **Negative regression** — an unrelated key is either ignored per the audited
  policy or rejected as unsupported; it never silently changes pond state.

---

## F-11 — Low — Delivered water and shortage are absent from the pond observation

- **Where** `src/farmbench/engine/animal-enterprises.ts#fishPondStatus`,
  `src/farmbench/engine/observe.ts#PondObservation`,
  `src/farmbench/engine/observe-views.ts` (pond projection).
- **Finding** `advanceAquacultureNight` persists `waterDeliveredLToday` and
  `waterShortagePct`, but the status/observation always publishes the nominal
  `waterLPerAcreToday: 2000` and omits those persisted fields. A shortage is
  visible only through the `POND_WATER_SHORTAGE` notice, not via the pond
  readout.
- **Evidence class** — source-verified.
- **Exact fix** Add `waterDeliveredLToday` and `waterShortagePct` to
  `fishPondStatus` and `PondObservation`; keep the nominal demand field as a
  separate requirement field.
- **Positive regression** — a low-well pond's status shows delivered < demand and
  a non-zero shortage; a healthy pond shows delivered == demand.
- **Negative regression** — no caller argument can set either field.

---

## F-12 — Low — Documentation says grade-C fish is blocked; source sells it at 0.85

- **Where** `lat.md/livestock-systems.md` (paragraph beginning "Harvested fish
  keep the grade stamped..."), `src/farmbench/engine/animal-enterprises.ts#fishLotConsumptionBlock`,
  `#sellFish`, `src/farmbench/engine/food-safety.ts#UNSOUND_LOT_GRADES`.
- **Finding** The doc says `fishLotConsumptionBlock` "blocks grade-C lots". The
  source does not: `UNSOUND_LOT_GRADES` does not contain `'C'`; `sellFish`
  applies the 0.85 multiplier and the source unit tests assert grade C is
  saleable.
- **Evidence class** — source-verified.
- **Exact fix** Update the doc sentence to say grade C is saleable at the 0.85
  multiplier and only unsound/quarantined labels block. (Docs weren't modified
  in this audit.)
- **Positive regression** — a test asserts a grade-C fish lot from a low-health
  pond sells at 0.85×.
- **Negative regression** — a lot with grade `cull`/`unsound` still returns
  `UNSOUND_LOT`.

---

## F-13 — Low — Season-chain symbols are owned by `lifecycle-chains.ts`, not `animal-enterprises.ts`

- **Where** `src/farmbench/engine/lifecycle-chains.ts#AQUACULTURE_SEASON_CHAIN`,
  `#POND_SEASON_START_DAY`, `#POND_SEASON_END_DAY`;
  `src/farmbench/engine/animal-enterprises.ts` imports them.
- **Finding** The prompt names these as `animal-enterprises.ts#...` symbols. They
  are present and live (60/330) but defined in `lifecycle-chains.ts` and not
  re-exported from `animal-enterprises.ts`.
- **Evidence class** — source-verified.
- **Exact fix** Re-export the three symbols from `animal-enterprises.ts` if the
  contract requires that module to own the public path; otherwise update the
  contract/doc reference to `lifecycle-chains.ts`.
- **Positive regression** — an import from `animal-enterprises.ts` resolves and
  equals 60/330.
- **Negative regression** — the values stay single-sourced (no duplicate
  literals).

---

## F-14 — Low — No ongoing feed/maintenance cost after the 120-day point; three seams are write-only

- **Where** `src/farmbench/engine/animal-enterprises.ts#advanceAquacultureNight`
  (no feed debit after maturity), `#harvestFishPond` (`residueLb`),
  `#advanceAquacultureNight` (`worstNightDeaths`), `#harvestFishPond`
  (`sourcePondId`).
- **Finding** The brief expects late harvest to accumulate feed cost past 120
  days. The engine stops charging feed at stocking and only charges optional
  care; holding a mature pond costs nothing but mortality (and optional care).
  `residueLb`, `worstNightDeaths` and `sourcePondId` are persisted but never
  read by any tool, ledger or observation.
- **Evidence class** — source-verified.
- **Exact fix** Either add a per-night maintenance feed charge while stocked past
  `FISH_GROWTH_DAYS` (and post it through `feed`), or update the brief/docs to
  say mature ponds do not consume feed. Wire or remove the three
  write-only fields.
- **Positive regression** — a pond held 10 days past maturity posts a measurable
  feed/maintenance cost and still declines in quality/survival.
- **Negative regression** — a pond harvested at day 120 incurs no post-maturity
  charge.

---

## F-15 — Low — Mass-mortality threshold (0.5/night) is unreachable

- **Where** `src/farmbench/engine/animal-enterprises.ts#POND_MASS_MORTALITY_SHARE`
  (`0.5`), `#advanceAquacultureNight` (`mortality = 0.005 * (1 + stress)`).
- **Finding** With the bounded stress terms, nightly mortality is at most
  roughly 0.0185; `deaths / openedWith` can never reach 0.5, so the
  `POND_MORTALITY` mass-mortality branch and `POND_MASS_MORTALITY_SHARE` are
  unreachable. The notice exists but no test or run can trigger it.
- **Evidence class** — source-verified.
- **Exact fix** Define a separate acute-mortality event (e.g., a severe
  oxygen/disease collapse multiplier) or lower the threshold to a reachable
  value; otherwise remove the dead branch and constant.
- **Positive regression** — a forced water-quality collapse triggers the mass
  mortality notice and worst-night stamp.
- **Negative regression** — ordinary 0.005 mortality never triggers it.

---

## F-16 — Low — 20-pond cap is non-binding with the shipped parcel catalog; pond ids can be reused

- **Where** `src/farmbench/engine/animal-enterprises.ts#MAX_FISH_PONDS` (20),
  `#buildFishPond` (`uniqueNoticeId('POND-...-N')`),
  `src/farmbench/catalog/data/parcels.json` (6 parcels).
- **Finding** Each parcel creates one field, so the shipped catalog supports at
  most six ponds; the 20-pond cap is never reached. Pond ids use the smallest
  free `POND-<year>-<n>` suffix, so after a structure sale a new pond can reuse
  a retired id (unlike the apiary high-water mark).
- **Evidence class** — source-verified.
- **Exact fix** Either add more land/field seams or lower the published cap;
  persist a pond high-water counter or use a monotonic sequence for pond ids.
- **Positive regression** — pond ids remain unique across sell/rebuild history.
- **Negative regression** — the cap still refuses the 21st pond with
  `POND_LIMIT_REACHED` when 20 exist.

---

## F-17 — Low — `CARE_TASK_SPECS.pond` is unreferenced by the pond path

- **Where** `src/farmbench/engine/care.ts#CARE_TASK_SPECS` (`pond` entry),
  `src/farmbench/engine/animal-enterprises.ts#careForFishPond`.
- **Finding** The published pond care spec (1 h, 500¢, +10 health, duty `care`)
  exists, but `careForFishPond` hardcodes the same numbers and never reads the
  spec or calls `recordCareTask`. A future change to either copy would silently
  diverge.
- **Evidence class** — source-verified.
- **Exact fix** Read `CARE_TASK_SPECS.pond` from `careForFishPond` and record
  the task through the shared care path (ties to F-09).
- **Positive regression** — changing the published spec changes the handler
  outcome (or a test asserts equal values).
- **Negative regression** — the fee/health delta remain a single authority.

---

## F-18 — Low — Fish mutation tools are not season-gated in availability; empty calls return UNKNOWN_ID

- **Where** `src/farmbench/tools/registry/crop-animal-expansion.ts` (all fish
  tool entries), `src/farmbench/engine/animal-enterprises.ts#pondActionInSeason`.
- **Finding** No fish tool has an `available(state)` predicate, so
  `stock_fish_pond`/`harvest_fish_pond` are advertised year-round even outside
  days 60–330; the handler refuses with `OUT_OF_SEASON`. Fish mutation tools also
  lack required-argument alternatives, so an empty call reaches the handler and
  returns `UNKNOWN_ID`/`UNKNOWN_FIELD` rather than a validation error. This is
  safe but adds agent friction.
- **Evidence class** — source-verified.
- **Exact fix** Add an `available` predicate (or return the season window in the
  tool description/status) for season-bound ponds, and add required-arg
  alternatives (`pondId`, `fieldId`, `fingerlings`) to `REQUIRED_TOOL_ARGS`.
- **Positive regression** — a call outside the season is refused with
  `OUT_OF_SEASON` and the enabling `get_lifecycle_duties`; an empty
  `stock_fish_pond` call is `VALIDATION_ERROR`.
- **Negative regression** — an in-season call with all args still succeeds.

---

## Resolved items verified in this pass (not re-reported as open)

- **FP-01 / pond drought behaviour** — `pondWaterSupplyL` curtails supply by
  `pondDroughtSeverity` when there are no wells/rights, and persists
  `waterDeliveredLToday` / `waterShortagePct` with a `POND_WATER_SHORTAGE` notice.
  Water shortage feeds health and mortality.
- **180¢/lb** — no implementation or doc still returns 180¢/lb; the catalog
  `fish-cents-per-lb` row is 500.
- **Season chain / growth / mortality / grades** — 60–330, 120 days, 0.005/day,
  A≥85 / B≥70 / C<70 and the 1.1/1.0/0.85 multipliers match the brief at source.
- **Grade-C sale** — allowed at 0.85; the stale doc line is F-12.
- **Harvest requires an active work order** — verified at source (with F-01
  timing caveat).

Every finding above needs a positive and negative regression in the source test
suite; no test was run in this pass.

---

## Implementation status (2026-12-30)

All 18 findings were addressed at the root cause and verified. Files changed:
`src/farmbench/engine/animal-enterprises.ts`,
`src/farmbench/engine/observe.ts`,
`src/farmbench/engine/observe-views.ts`,
`src/farmbench/engine/state/invariants-extra.ts`,
`src/farmbench/tools/registry.ts`,
`src/farmbench/tools/registry/crop-animal-expansion.ts`,
`src/farmbench/tools/registry/structures.ts`,
`src/farmbench/tools/tool-codes.ts`,
`lat.md/livestock-systems.md`,
`tests/unit/entity-readiness/animals-fish-pond.test.ts`,
`tests/unit/tools/registry-inventory.test.ts`.

Evidence commands (all run against the fixed tree):
`bun test tests/unit/entity-readiness/animals-fish-pond.test.ts` (34 pass),
`bun test tests/unit/v6-aquaculture-implementation.test.ts tests/unit/engine/animal-enterprises-fish-grade.test.ts tests/unit/engine/crop-animal-expansion.test.ts`,
`bunx biome check` on touched files, `lat check`. See `verification.md` for the
exact commands and results.

### Per-finding status

| Finding | Severity | Status | Files / symbols changed | Evidence |
|---|---|---|---|---|
| F-01 | High | Implemented and verified (already present on entry; re-verified) | `src/farmbench/engine/scheduler/index.ts#runScheduler` leaves fish harvest orders active; `animal-enterprises.ts#harvestFishPond` accepts the still-active order | `tests/unit/v6-aquaculture-implementation.test.ts` F14-07 (scheduler pass leaves order active and harvest succeeds); `animals-fish-pond.test.ts` harvest chain tests |
| F-02 | Medium | Implemented and verified (already present on entry; re-verified) | `animal-enterprises.ts#fishPondFieldBuildBlock` tenure gate; `w3-read-tools.ts#aquacultureForField` reads the same gate | `animals-fish-pond.test.ts` EN-F02; `v6-aquaculture-implementation.test.ts` F14-10 (FIELD_NOT_OWNED / buy_land) |
| F-03 | Medium | Implemented and verified | `animal-enterprises.ts#fishPondFieldBuildBlock` + `#buildFishPond` call `community.ts#waterSetbackGate` (`WATER_SETBACK_VIOLATION`); `advanceAquacultureNight` computes persisted `contaminationPct` from `soil.ts#runoffForField` and feeds it into pond health/mortality; `tools/tool-codes.ts` registers `WATER_SETBACK_VIOLATION` | `animals-fish-pond.test.ts` EN-F03 (setback refusal + safe build + runoff contamination) |
| F-04 | Medium | Implemented and verified | `animal-enterprises.ts#fishPondStatus` + `observe.ts#PondObservation` + `observe-views.ts` publish `residueLb`, `residueDisposalCents`, `residueDigested`; new `animal-enterprises.ts#digestFishPondResidue` wired as `manage_fish_pond action=digest`; `FishPondState.residueDigestedYearIndex` once-per-year key | `animals-fish-pond.test.ts` EN-F04 (published, cleared, single posting, ALREADY_APPLIED, NO_RESIDUE) |
| F-05 | Medium | Implemented and verified | `tools/registry/structures.ts#structureInUse` refuses a stocked pond (`PRECONDITION_FAILED`, enabling `harvest_fish_pond`); empty pond remains sellable | `animals-fish-pond.test.ts` EN-F05 |
| F-06 | Medium | Implemented and verified | `animal-enterprises.ts#sellFish` skips blocked/dead lots and returns the first block only when nothing sellable remains; `fishLotConsumptionBlock` advertises `dispose_unsound_fish_lot`; new `#disposeUnsoundFishLot` + `dispose_unsound_fish_lot` registry tool (paid write-off, lot removal is the once key) | `animals-fish-pond.test.ts` EN-F06 (clean lot sells, blocked lot reports UNSOUND_LOT with disposal tool, write-off, clean lot refused) |
| F-07 | Medium | Implemented and verified | `animal-enterprises.ts#FishPondState` gains `diseaseName`/`diseaseSeverityPct`/`diseaseDaysRemaining`/`diseaseTreatmentDaysRemaining`; `advanceAquacultureNight` establishes/escalates/clears a named episode (`POND_PATHOGENS`); `treatFishPond` opens the treatment course; status/observation publish it | `animals-fish-pond.test.ts` EN-F07 (untreated stays sick, treated clears after 3 nights) |
| F-08 | Medium | Implemented and verified | `animal-enterprises.ts#fishPondEconomics` (capital, variable cost, expected survival/revenue, payback); `get_fish_pond_status` returns `pondEconomics` per pond | `animals-fish-pond.test.ts` EN-F08 |
| F-09 | Medium | Implemented and verified | `animal-enterprises.ts#careForFishPond` reserves published hours against the day's pond care ledger (`workerAvailable` capacity + `OWNER_OPERATOR_BANDS.maxHoursPerDay`), records `FishPondState.careTasks` | `animals-fish-pond.test.ts` EN-F09 (care ledger written; daily capacity refusal) |
| F-10 | Low | Implemented and verified | `crop-animal-expansion.ts` `manage_fish_pond` gets a closed hand-written `inputSchema` (`action`, `pondId`, `pond_id`, `ration`, `points`) and the `digest` action | `animals-fish-pond.test.ts` EN-F10 (schema has `points`, drops unrelated keys; repair points restores 3) |
| F-11 | Low | Implemented and verified | `animal-enterprises.ts#fishPondStatus` + `observe.ts#PondObservation` + `observe-views.ts` publish `waterDeliveredLToday` / `waterShortagePct` | `animals-fish-pond.test.ts` EN-F11 |
| F-12 | Low | Implemented and verified | `lat.md/livestock-systems.md` grade-C sentence corrected to saleable at 0.85 | `lat check`; `animals-fish-pond.test.ts` FP-02 (grade C sold at 0.85) |
| F-13 | Low | Implemented and verified | `animal-enterprises.ts` re-exports `AQUACULTURE_SEASON_CHAIN`, `POND_SEASON_START_DAY`, `POND_SEASON_END_DAY` from `lifecycle-chains.ts` | `animals-fish-pond.test.ts` EN-F13 |
| F-14 | Low | Implemented and verified | `advanceAquacultureNight` charges `POND_POST_MATURITY_FEED_CENTS_PER_FISH_PER_NIGHT` past 120 growth days through a `maintenance feed` ledger entry; `worstNightDeaths` published in status/observation; `sourcePondId` read by `get_fish_pond_status.harvestedLots` | `animals-fish-pond.test.ts` EN-F14 |
| F-15 | Low | Implemented and verified | `POND_OXYGEN_COLLAPSE_PCT` + `POND_ACUTE_MORTALITY_RATE` in `advanceAquacultureNight`: a critically hypoxic, stressed pond takes an acute fish kill above `POND_MASS_MORTALITY_SHARE`, firing the mass-mortality notice and worst-night stamp | `animals-fish-pond.test.ts` EN-F15 (ordinary 0.005 nights never fire it) |
| F-16 | Low | Implemented and verified | `AquacultureState.pondSequence` monotonic counter used by `buildFishPond` and preserved by every aquaculture writer | `animals-fish-pond.test.ts` EN-F16 |
| F-17 | Low | Implemented and verified | `careForFishPond` reads `CARE_TASK_SPECS.pond` (`hours`, `costCents`, `healthDelta`) as the single authority | `animals-fish-pond.test.ts` EN-F17 |
| F-18 | Low | Implemented and verified | `stock_fish_pond`/`harvest_fish_pond` gain `available(state)` season predicates; `registry.ts` `REQUIRED_TOOL_ARGS` covers `build_fish_pond` acres, work-order/stock/harvest pondId, stock fingerlings, sell quantity and manage pondId | `animals-fish-pond.test.ts` EN-F18 (off-season tools hidden, OUT_OF_SEASON, empty calls VALIDATION_ERROR) |

### Intentional behaviour changes

- Pond siting now refuses fields within `WATER_SETBACK_MIN_DISTANCE_M` (30 m)
  of a water body with `WATER_SETBACK_VIOLATION`; fields on the opening home
  place are 60 m away so existing builds are unaffected.
- A pond held past maturity now pays a maintenance feed entry (1¢ per surviving
  fish per Night) through `feed`/`cash`.
- `sell_fish` now sells only the sellable share of its quantity instead of
  refusing the whole sale on one blocked lot; requesting more than the sellable
  share still returns `INSUFFICIENT_INVENTORY`.
- `manage_fish_pond`'s provider schema is closed; unrelated legacy keys are no
  longer advertised (they fail boundary validation).
- A named disease episode is created when pressure crosses the alert threshold;
  treatment takes a 3-night course to clear instead of a flat, instantaneous
  cut, and untreated outbreaks escalate to chronic.
