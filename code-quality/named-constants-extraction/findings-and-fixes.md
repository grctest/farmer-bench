# Findings and fixes — named-constants extraction

Severity-ranked findings from a source-verified, read-only audit of meaningful
literals in `src/farmbench/**`. Every cited symbol was opened in source and its
owner / call sites traced against the non-test `lat.md/` design docs,
`README.md`, and `CONTRIBUTING.md`. Per the ANALYSIS ONLY banner, all fixes are
**proposals** recorded here; no source, test, config, `lat.md/`, or generated
file was changed. Files were found with CRLF line terminators in this provided
working tree; the line numbers below are the source line numbers and are
unaffected by that. No live model provider was used.

Design anchoring used throughout: `lat.md/design-decisions.md` (hash order,
comparability, resource discipline), `lat.md/core-primitives.md` (money, units,
calendar constants keep exact values), `lat.md/catalog-domains.md` and
`lat.md/catalog-loaders.md` (provenance of estimate/low data), and
`lat.md/error-model.md` (stable code sets already named).

## Summary table

| ID | Severity | Finding | Owning module / step |
|---|---|---|---|
| F-01 | **High** | Frozen crop-year length `365` re-inlined in 15+ modules despite `DAYS_PER_CROP_YEAR`; inconsistent even inside `calendar.ts` and `weather.ts`. | core/calendar.ts; steps 1–2, 4 |
| F-02 | **High** | Frozen tick-year length `1460` and phases-per-day `4` re-inlined in annual→tick probability, ETA and schema math; a duplicate named owner `GRID_TICKS_PER_YEAR = 1460` also exists. | core/calendar.ts, engine/spatial/grid-tick.ts; steps 1–2, 4 |
| F-03 | **Medium-High** | Two distinct absolute-day coordinates re-derived inline (`yearIndex*365+day` vs `+day-1`); canonical `absoluteRunDay` bypassed and shadowed by `water-rights.ts#absoluteDay`. | core/calendar.ts; steps 1–2, 4 |
| F-04 | **Medium** | Apiary mite thresholds: named owner `WINTER_RISK_MITE_THRESHOLD = 0.25` re-inlined in `apiaryAlerts`; alert text hardcodes "50% damage gate" while the `0.5` gate is a separate literal; `0.4`/`0.7` also unnamed. | engine/bees.ts; steps 1–4 |
| F-05 | **Medium** | Provisional credit-rating cutoffs (`0.65, 0.5, 0.45, 1, 1.5, 0.85, 0.3`) inline in `ratingFromSignals`, status carried only by a doc comment. | engine/credit.ts; steps 1–4 |
| F-06 | **Medium** | Frozen astronomy/calendar and physical constants inline with no name: tilt `23.44`, equinox offset `81`, hours/day `24`, week length `7`, convective extent `10_000`, solar floor `2`, cloud factor `0.86`. | core/calendar.ts, engine/weather.ts; steps 1–4 |
| F-07 | **Medium-Low** | Further domain threshold families with no named owner (apiary-quality loss/wind/frost bands; application-constraints boom-height bands). Extract per owning module after confirming each is one rule. | engine/apiary-quality.ts, engine/application-constraints.ts; steps 1–3 |
| F-08 | **Info (works)** | The §4 anchors are already correctly named in their owner modules; catalog `estimate`/`low` provenance blocks are intact. Keep frozen — do not extract or re-inline. | core/*, engine/*, tools/tool-codes.ts; step 4 |

---

## F-01 — High — frozen `365` re-inlined across modules and within owner files

- **Evidence:** The frozen owner is `src/farmbench/core/calendar.ts:4`
  `export const DAYS_PER_CROP_YEAR = 365` (backlinked to
  `[[core-primitives#Core primitives#Calendar]]` at line 1). Dozens of sites
  re-inline the literal instead of importing it. Verified examples:
  `core/calendar.ts:127` (`/ 365` in the daylight declination), `:136`
  (`runDay > 365`), `:137` (error text "1 through 365"), `:183`
  (`janDay > 365`), `:185` (error text). Within a *single* file,
  `engine/weather.ts:263` guards with `DAYS_PER_CROP_YEAR` while `:304` uses
  `365` three dozen lines later (plus `:305` error text, `:406`, `:407`,
  `:442`, `:444`, `:479`, `:480`, `:595`, `:596`, `:853`, `:1137`, `:1138`,
  `:1240`). Other engine modules: `engine/workforce.ts:284,291,337,341`;
  `engine/wildlife.ts:29,59,90,152,227,295,430`;
  `engine/water-rights.ts:571`; `engine/compliance.ts:171,194,631,632`;
  `engine/weather-compound-disasters.ts:175,176,203,204`;
  `catalog/varieties.ts:197,199`;
  `tools/registry-work-order-planting.ts:261,345,587`;
  `tools/registry/herd-work.ts:37`;
  `tools/registry/machinery.ts:381,384,385,414,415,749,750,791,792,1023,1028,1033,1038,1045`
  (this file also declares a separate `PROVISIONAL_EQUIPMENT_LOAN_TERM_DAYS =
  365` at `:71`). Runner/validity defaults: `runner/personas.ts:355`,
  `runner/lifecycle-drivers.ts:649,778,790,814,832,966,1070,1141,1332`,
  `runner/scripted.ts:293`, `runner/scenario-library.ts:76..252` (19 sites),
  `runner/detection-sweep.ts:100`, `validity/baselines.ts:211`.
  `lat.md/core-primitives#Calendar` names `DAYS_PER_CROP_YEAR` and
  `TICKS_PER_CROP_YEAR` as the frozen horizon; `lat.md/design-decisions#Comparability
  contracts` makes frozen values part of run identity.
- **Effect:** The value is currently correct, so no golden hash changes today,
  but the rule exists in ~15 copies. Any future horizon change (or a typo in
  one guard) silently diverges guards, horizon defaults, and catalog maxima
  from the canonical calendar — exactly the "silent divergence" this audit is
  meant to stop. Several error strings also duplicate the number, so they
  would lie if `DAYS_PER_CROP_YEAR` changed.
- **Fix (proposed, not applied):** In each listed module, import
  `DAYS_PER_CROP_YEAR` from `../core/calendar.ts` (or the relative path for
  tools/runner/catalog) and replace the bare `365` with it; build error text as
  `` `... 1 through ${DAYS_PER_CROP_YEAR}` ``. In `core/calendar.ts` itself
  replace `:127`, `:136`, `:137`, `:183`, `:185` with the already-local
  constant. Keep the literal **only** as the single definition at
  `core/calendar.ts:4`. Do not change the value 365 or any arithmetic. For
  `runner/*` `options.days ?? 365`, reference the constant as the default
  horizon. Leave `catalog/data/**` JSON untouched.

## F-02 — High — frozen `1460` / `4` re-inlined; duplicate tick-year owner

- **Evidence:** Frozen owners are `core/calendar.ts:6` `PHASES_PER_DAY = 4` and
  `:8` `TICKS_PER_CROP_YEAR = DAYS_PER_CROP_YEAR * PHASES_PER_DAY` (1460),
  documented in `lat.md/core-primitives#Calendar`. Re-inlined sites:
  `engine/events.ts:135` and `:253`
  (`pTick = 1 - (1 - pYear) ** (1 / 1460)` — annual→per-tick hazard conversion),
  `engine/input-market.ts:829` and `:865`
  (`dueYearIndex * 1460 + (dueDay - 1) * 4` — delivery ETA tick), whose guard
  at `:862` also re-inlines `365`; `runner/dispatcher-scripted.ts:46`
  (`years * 1460`); `catalog/schemas.ts:550`
  (`duration_ticks: Type.Integer({ maximum: 1460 })`). Separately,
  `engine/spatial/grid-tick.ts:110` declares
  `export const GRID_TICKS_PER_YEAR = 1460` with the comment "4 phases x 365
  days" — a second named owner for the same frozen value.
- **Effect:** The annual→tick conversion and ETA arithmetic are
  comparability-sensitive (they affect event timing and input delivery), yet
  are detached from the calendar owner; a calendar change would not reach
  them. The duplicate `GRID_TICKS_PER_YEAR` can drift from
  `TICKS_PER_CROP_YEAR`.
- **Fix (proposed, not applied):** Import `TICKS_PER_CROP_YEAR` and
  `PHASES_PER_DAY` in `events.ts`, `input-market.ts`, `dispatcher-scripted.ts`,
  and use them at the cited lines (and `DAYS_PER_CROP_YEAR` at
  `input-market.ts:862`). In `catalog/schemas.ts:550`, set the TypeBox maximum
  to `TICKS_PER_CROP_YEAR` (core is a leaf, so catalog → core does not create a
  cycle; verify with `bun run cycles`). For the duplicate owner, do **not**
  delete `GRID_TICKS_PER_YEAR` blindly (scope guardrail: it is a published
  spatial symbol); redefine it as
  `export const GRID_TICKS_PER_YEAR = TICKS_PER_CROP_YEAR` so the local name
  survives while the value has one authority. Preserve 1460 and 4 exactly.

## F-03 — Medium-High — two absolute-day coordinates re-derived; canonical helper bypassed

- **Evidence:** `core/calendar.ts:45-53` defines the canonical zero-based
  `absoluteRunDay(yearIndex, day) = yearIndex * DAYS_PER_CROP_YEAR + day - 1`
  (linked from `lat.md/simulation#Simulation core#Absolute day and horizons`).
  Call sites re-derive it inline, and two different coordinates exist:
  - zero-based form: `engine/compliance.ts:631-632`
    (`yearIndex * 365 + (day - 1)`, compared against `+ 90` at `:633`),
    `engine/observe-alerts.ts:101,290,302`,
    `tools/registry/observe.ts:181,222,223`,
    `engine/financial-report.ts:89,161`,
    `engine/observe-alerts.ts:107-108` (reverse conversion).
  - one-based form: `engine/workforce.ts:284,291,337,341`
    (`yearIndex * 365 + day`), `engine/water-rights.ts:569-572` which defines a
    *local* `absoluteDay(yearIndex, day) = yearIndex * 365 + day`,
    and `tools/registry/herd-work.ts:37`. Both are used for persisted
  deadlines / duty intervals, so the coordinate choice is load-bearing.
- **Effect:** This is a semantic divergence, not just cosmetic: a reader cannot
  tell whether an "absolute day" is zero- or one-based, and `water-rights.ts`'s
  `absoluteDay` shadows the canonical name with different semantics. Changing
  one copy for a horizon edit breaks deadline math while leaving the others
  intact.
- **Fix (proposed, not applied):** Convert zero-based sites to call
  `absoluteRunDay(yearIndex, day)` (they match it exactly). At one-based sites,
  do **not** silently switch coordinates — keep `+ day` semantics, replace
  `365` with `DAYS_PER_CROP_YEAR`, and add a Purpose/Owner/Sync comment on
  `water-rights.ts#absoluteDay` stating it is a one-based coordinate distinct
  from `core/calendar.ts#absoluteRunDay` (zero-based), per the "do not merge
  two similar-looking rules without proof" guardrail. No numeric change.

## F-04 — Medium — apiary mite thresholds: re-inlined owner and drifted message

- **Evidence:** `engine/bees.ts:148`
  `export const WINTER_RISK_MITE_THRESHOLD = 0.25` is the named owner, used at
  `:171` in the winter-risk flag. `apiaryAlerts` re-inlines the same `0.25` at
  `:653` (`colony.miteLevel > 0.25 || varroaSeason >= 0.7`) and adds unnamed
  `0.4` (`:658`, severity `'high'`). The health-debit gate is a separate bare
  `0.5` at `:300` with fixed deltas `-5`/`+1` (`:301-302`). The alert message
  at `:657` hardcodes the string `"the 50% damage gate"`, which is the textual
  twin of the `0.5` literal at `:300`. The module otherwise follows the naming
  convention (`MITE_SEASONAL_GAIN`, `MITE_GROWTH_HEALTH_FLOOR`,
  `WINTER_STARVATION_HEALTH_PER_TICK`, etc.), and
  `lat.md/crops`/`lat.md/environmental-systems` describe these apiary
  thresholds as provisional catalog-driven values, not new calibrated truth.
- **Effect:** Two expressions of the "mite load needs attention" rule can
  diverge silently, and if the damage gate is re-tuned the alert will claim a
  wrong percentage — a self-inconsistent agent-visible message.
- **Fix (proposed, not applied):** At `:653`, reference
  `WINTER_RISK_MITE_THRESHOLD` **only if** the winter-risk and treatment-alert
  rules are proven identical; otherwise declare a second named constant (e.g.
  `MITE_TREATMENT_ALERT_THRESHOLD = 0.25`) with its own Purpose/Owner/Sync and
  keep both values 0.25. Name the `0.7` seasonal gate
  (`VARROA_SEASON_ALERT_FLOOR`) and `0.4` high-severity cut
  (`MITE_ALERT_HIGH_SEVERITY_THRESHOLD`) in `bees.ts`. Name the `0.5` health
  gate (`MITE_HEALTH_DEBIT_THRESHOLD = 0.5`) and derive the `:657` message from
  it via `` `${Math.round(MITE_HEALTH_DEBIT_THRESHOLD * 100)}% damage gate` ``
  instead of the hardcoded "50%". Preserve 5/1 health deltas exactly and mark
  all new constants provisional (source: catalog estimate/low) in their Sync
  lines — do not label them calibrated.

## F-05 — Medium — provisional credit-rating cutoffs inline

- **Evidence:** `engine/credit.ts:305-330` `ratingFromSignals` reads cutoffs
  `0.65` (`:319`), `0.5` (`:319`), `0.45` (`:323`), `1` (`:319`), `1.5`
  (`:324`), `0.85` (`:325`), `0.3` (`:326`). Its doc comment (`:305-310`)
  explicitly says "Thresholds are provisional ... rather than a sourced
  table." `lat.md/finance#Credit and debt` documents
  `DEFAULT_PRIME_PCT`, `creditRateBps`, and calibrated lender denial triggers
  in `calibrated-finance.ts#CALIBRATED_LENDERS` as the *named* owner of rating
  policy; these four-tier cutoffs remain local, unnamed literals.
- **Effect:** The only record that these are provisional is a comment inside
  one function; a reader cannot tell whether the numbers are calibrated, and
  a future edit has no single named anchor to update.
- **Fix (proposed, not applied):** In `engine/credit.ts`, declare a module-local
  frozen record, e.g.
  `const CREDIT_RATING_CUTOFFS = Object.freeze({ cDebtToNavMax: 0.65,
  cInterestCoverageMin: 1, cPaymentHistoryMin: 0.5, bDebtToNavMax: 0.45,
  bInterestCoverageMin: 1.5, bPaymentHistoryMin: 0.85, bLandEquityMin: 0.3 })`
  with a Purpose/Owner/Sync comment stating "provisional published shape, not
  calibrated; owner engine/credit.ts; keep distinct from
  calibrated-finance.ts#CALIBRATED_LENDERS." Reference it at `:319-326`.
  Preserve every value and the branch order.

## F-06 — Medium — frozen astronomy / physical constants inline

- **Evidence:** `core/calendar.ts:121-132` `daylightHoursForRunDay` uses the
  bare literals `23.44` (axial tilt, `:126`), `81` (spring-equinox day offset,
  `:127`), `365` (F-01), `24` (hours/day, `:131`), and clamp bounds `-1`/`1`
  (`:130`), while the latitude is already named as
  `DAYLIGHT_LATITUDE_RADIANS = (42 * Math.PI) / 180` (`:23`). Weekday math uses
  `7`   twice on `:113` with `WEEKDAYS` already named. `engine/weather.ts`
  names `CLEAR_SKY_SOLAR_MEAN_MJ` and `CLOUD_FACTOR_MEAN` (`:289,:291`) but
  leaves the convective-cell half-extent `10_000` m (`:281,:283`), the clear-sky
  floor `2` MJ (`:297`), and the envelope `8`/`12` (`:295`) inline. These are
  frozen, comparability-relevant values (they feed daylight hours and the
  hashed weather path).
- **Effect:** The meaning of `23.44`, `81`, and `10_000` is only recoverable
  from comments; there is no single anchor if the standard latitude or Ames
  envelope is revised, and the `365` at `:127` is a duplicate of the owner
  (F-01).
- **Fix (proposed, not applied):** In `core/calendar.ts`, name
  `AXIAL_TILT_DEGREES = 23.44`, `SPRING_EQUINOX_DAY_OFFSET = 81`,
  `HOURS_PER_DAY = 24`, `DAYS_PER_WEEK = 7`, `COSINE_CLAMP_MIN/MAX = -1/1`,
  each with a Purpose/Owner/Sync comment recording units and "frozen —
  comparability" status, and reuse them at `:113,:126,:127,:130,:131`.
  In `engine/weather.ts`, name `CONVECTIVE_CELL_HALF_EXTENT_M = 10_000` and
  `MIN_CLEAR_SKY_SOLAR_MJ = 2` (and optionally `CLEAR_SKY_BASE_MJ = 8`,
  `CLEAR_SKY_AMPLITUDE_MJ = 12`). Preserve every value and formula exactly;
  these are frozen, not calibrated-anew.

## F-07 — Medium-Low — further unnamed domain threshold families

- **Evidence:** `engine/apiary-quality.ts` is already heavily named
  (`FORAGE_MIN_BLOOM_TEMP_C`, `SMOKE_TAINT_ONSET_INDEX`,
  `VARROA_WINTER_GROWTH_FLOOR`, ...) but still contains inline bands:
  temperature envelope `0.25 + 0.75 * ... (5, 20)` at `:88`, drought floor
  `0.3`/`0.7` at `:95`, storage loss caps `30`, `0.5`, `65`, `0.4`, `60` at
  `:221-232`, wind `4`/`0.12` and frost `2`/`0.7` at `:380-383`, proximity
  `0.5` at `:516`. `engine/application-constraints.ts:874-875,911` uses boom
  height bands `0.3`/`1.5` and `0.4`/`1.0` m with fallback factors `0.5`/`0.9`.
- **Effect:** These are meaningful physical thresholds but, unlike their
  neighbouring named constants, carry no owner comment; readers cannot tell
  whether they are provisional or sourced.
- **Fix (proposed, not applied):** After confirming each group is a single
  rule (no merging of genuinely different thresholds), extract in place into
  the owning module, e.g. `HONEY_STORAGE_HEAT_LOSS_CAP_PCT = 30`,
  `HIVE_SITE_MAX_WIND_MS = 4`, `SPRAY_BOOM_HEIGHT_MIN_M = 0.3`,
  `SPRAY_BOOM_HEIGHT_MAX_M = 1.5`, with Purpose/Owner/Sync comments tagging
  units and provisional/calibrated status. Because this family is
  lower-confidence than F-01–F-06, implement it after the higher-severity
  items and re-verify each against `lat.md/catalog-domains#Registers and
  realism data` before promoting any value to "calibrated".

## F-08 — Info (verified working, keep frozen)

- The §4 anchors are properly named in their owner modules:
  `core/calendar.ts#DAYS_PER_CROP_YEAR`, `#TICKS_PER_CROP_YEAR`,
  `#PHASES_PER_DAY`, `#absoluteRunDay` (`core/calendar.ts:4,8,6,45`);
  `engine/clock.ts#PHASE_WINDOWS` (`:20-49`, phases and round budgets);
  `engine/tick.ts#CANONICAL_SYSTEM_ORDER` (`:18-35`, hash/comparability order);
  `engine/finance-system.ts#createFinanceSystem` (`:75`, subsystem order is
  hash order, documented at `:1-9`);
  `core/rng.ts#RNG_STREAMS` (`:7-87`), `core/errors.ts#ERROR_CODES` (`:14-54`),
  `tools/tool-codes.ts#CANONICAL_TOOL_ERROR_CODES` (`:23-34`) — all named,
  closed sets with `// @lat:` backlinks where required. Do **not** re-inline or
  "improve" any of them. [[lat.md/design-decisions#Design decisions#Hash order]]
  and [[lat.md/error-model#Error model#Tool result codes]] rely on them being
  stable.
- Catalog data keeps its provenance: 72 JSON files under
  `src/farmbench/catalog/data/` carry a `"provenance"` block; e.g.
  `catalog/data/apiary/apiary.json` ends with
  `"provenance": { "source": "estimate", "confidence": "low" }`.
  `catalog/provisional.ts#PROVISIONAL_REGISTER` and `#SOURCE_REGISTER` track
  estimates. Extractions must read these values through their catalog loaders
  and must never promote an `estimate`/`low` number into a code-level constant
  presented as truth. [[lat.md/catalog-domains#Catalog domains#Registers and realism data]]
- `validity/gates.ts:9-10` correctly aliases the frozen year length
  (`const REFERENCE_CROP_YEAR_DAYS = DAYS_PER_CROP_YEAR`) rather than inlining
  it — a positive example to follow.

## Recommended fix order

1. **F-01, F-02** — route every frozen `365`/`1460`/`4` through the calendar
   owners and alias `GRID_TICKS_PER_YEAR`; highest divergence risk, zero value
   change.
2. **F-03** — replace zero-based re-derivations with `absoluteRunDay` and
   document the distinct one-based coordinate; prevents deadline drift.
3. **F-04, F-05** — name the apiary and credit thresholds and fix the drifted
   "50%" message; these are agent-visible / decision-bearing rules.
4. **F-06** — name the frozen astronomy/physical constants in `calendar.ts` and
   `weather.ts`.
5. **F-07** — lower-confidence threshold families, after per-value rule
   verification. F-08 needs no change, only preservation.

## Validation evidence (read-only; no repository file modified)

| Command | Result | Key output |
|---|---|---|
| `bun run types` (bun 1.4.4) | **PASS** | `$ tsc --noEmit`, exit 0. |
| `bun run reference:check` | **PASS** | `Reference year verified (3 seeds, 1 fields, 12 scenarios).`, exit 0 — reference year / golden hashes unchanged. |
| `bun run lint` | **FAIL** (pre-existing) | `Checked 1183 files`, `Found 42 errors` — Biome format errors are CRLF-vs-LF (`␍`) artifacts of this provided working tree (`biome.json` pins `lineEnding: lf`; e.g. `core/units.ts` has 213 CR / 213 LF). Unrelated to this audit; no file was reformatted. |
| `bun run check` | **FAIL** (pre-existing) | Stops at its first step (`lint`) for the same CRLF reason. |
| `lat check` | **FAIL** (no diagnostic exposed) | Tool returned only `Check failed`; no detailed report is available. `lat.md/` was not modified by this audit. |

Because no source change was applied, the passing type/reference gates confirm
the current committed values and behavior are intact; the proposal set, once
implemented, must be re-run against these same gates with the same expected
outputs. See `step6-validation.md` for full transcripts.
