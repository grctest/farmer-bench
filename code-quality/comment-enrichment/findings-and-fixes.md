# Findings and fixes — comment enrichment (Purpose / Owner / Sync)

Severity-ranked, source-verified findings from a read-only audit of FarmBench's
documentation comments against `CONTRIBUTING.md#Documentation comments`
(lines 34–52). "Source-verified" means each symbol, its current comment, its
implementation and its `@lat:` backlink were read in `src/` and `lat.md/`.
No repository file was changed: every **Fix** below is proposed text for a
later, separate implementation request. No live model provider was invoked.

## Summary table

| ID | Severity | Finding | Files / steps |
|---|---|---|---|
| F-01 | **High** | `Money` — the brand every ledger path depends on is described as "a named money variant used across money"; integer-cents unit, safe range and half-even authority are absent at the definition. | `core/money.ts` · 1,2,4 |
| F-02 | **High** | Crop-year horizon constants carry no Purpose/Sync: `DAYS_PER_CROP_YEAR` has Owner only, `PHASES_PER_DAY`/`TICKS_PER_CROP_YEAR` are pure restatements, and the calendar type aliases are generated boilerplate. | `core/calendar.ts` · 1,2,4 |
| F-03 | **High** | `CANONICAL_SYSTEM_ORDER`'s comparability contract lives only in the file header; the symbol comment is a restatement with no Owner/Sync, sitting under two `@lat:` backlinks. | `engine/tick.ts` · 1,2,5 |
| F-04 | **High** | `createFinanceSystem`'s hash-order Sync ("ledger-posting order = hash order") is ~66 lines above the function; the symbol comment next to its backlinks is a flat subsystem list. | `engine/finance-system.ts` · 1,2,5 |
| F-05 | **Medium-High** | Ruleset/fidelity parsers and spatial defaults — the trust-boundary gates that decide comparability — have restatement comments with no unit, authority or "never mix rulesets" Sync. | `engine/run-config.ts` · 1,2,4 |
| F-06 | **Medium-High** | `buildObservation` has a hash-order `@lat:` backlink but a one-line comment; the actual code-unit sorting obligation is invisible at the definition. | `engine/observe.ts` · 1,2,5 |
| F-07 | **Medium** | Stable code sets omit branch-on/parity Sync: `ERROR_CODES` has no code-set Purpose at the symbol, `CANONICAL_TOOL_ERROR_CODES` lacks alias/inventory Sync, and both code unions are restatements. | `core/errors.ts`, `tools/tool-codes.ts` · 1,2,5 |
| F-08 | **Medium** | Physics/money/rule constants omit unit and calibrated/provisional status, with enriched siblings in the same files proving the intended bar (e.g. `FORAGE_MAX_BLOOM_TEMP_C` vs `FORAGE_MIN_BLOOM_TEMP_C`). | `core/units.ts`, `engine/apiary-quality.ts`, `engine/crop-valuation.ts`, `engine/elevator.ts` · 1,4 |
| F-09 | **Medium** | ~1,676 templated restatements across `src/farmbench/**` need a triage policy, not a blanket rewrite; highest risk is vocabulary-owner modules, not raw volume. | `src/farmbench/**` · 1,3 |
| F-10 | **Medium** | Validation baseline is red: `bun run lint` fails with 42 errors, 5 of them CRLF-vs-LF format errors in the exact core files being enriched; `lat check` is unavailable in this environment. | `biome.json`, `core/*.ts` · 6 |
| F-11 | **Info (works)** | Coverage, backlinks and several exemplar comments are already correct; the audit's net effect is neutral-to-positive and changes no behavior. | all · 3,5,6 |

---

## F-01 — High — `Money` brand comment restates the name

- **Evidence:** `src/farmbench/core/money.ts:4-6` — `// @lat:
  [[core-primitives#Core primitives#Money and rounding]]` then
  `/** Named money variant used across money. */` above
  `export type Money = number & { readonly [moneyBrand]: 'Money' };`. The real
  contract is visible only in neighbours: `moneyFromCents` brands integer cents
  (`:8-10`), `assertSafeInteger` bounds the range (`:13-19`), and
  `roundHalfEvenRatio` / `applyRatioHalfEven` / `allocateMoney` own exact splits
  (`:32-70+`). `lat.md/core-primitives.md:17` calls `Money` "the branded amount
  type".
- **Effect:** a reader at the definition cannot learn that `Money` is integer
  cents, safe-integer bounded, and half-even rounded, nor that the brand exists
  to stop a bushel/kg/hour quantity being passed as cash. That is precisely the
  decision the comment should support.
- **Fix — PROPOSED replacement for the comment at `money.ts:5` (keep the
  `@lat:` line at `:4` verbatim, directly above):**

  ```ts
  /**
   * Branded money amount held as integer cents.
   *
   * Purpose: keeps cash type-distinct from physical quantities (bushels, kg,
   * hours) so ledger, finance, market and scoring callers cannot pass a
   * quantity where money is expected. Owner: core/money.ts.
   * Sync: construct only through moneyFromCents; values must be safe integers
   * in cents, and splits/prorations must use this module's half-even helpers.
   */
  ```

## F-02 — High — calendar horizon constants lack Purpose/Sync

- **Evidence:** `src/farmbench/core/calendar.ts:3-8`:
  `/** Frozen crop-year length in days. Owner: core/calendar.ts. */` above
  `DAYS_PER_CROP_YEAR = 365` (Owner but no Purpose/Sync);
  `/** Simulation phases in one day; the clock phase list owns the canonical four. */`
  above `PHASES_PER_DAY = 4`; `/** Ticks (phase ends) in one crop year. */`
  above `TICKS_PER_CROP_YEAR = DAYS_PER_CROP_YEAR * PHASES_PER_DAY`. Type aliases
  at `:25,27,29` are "Named calendar month/season/weekday variant used across
  calendar." `lat.md/core-primitives.md:29` and
  `lat.md/design-decisions.md#Determinism first` make these the fixed horizon.
- **Effect:** the arithmetic and its authority are invisible at the definition.
  A maintainer changing `PHASES_PER_DAY` (or adding leap days) would not be told
  that the clock owns the four phases, that `TICKS_PER_CROP_YEAR` is derived, or
  that golden hashes and date conversions depend on both.
- **Fix — PROPOSED replacements in `calendar.ts`:**

  ```ts
  // (keep @lat at :1)
  /**
   * Frozen crop-year length in days (365, no leap day).
   *
   * Purpose: the single horizon used by the clock, absoluteRunDay, attempt
   * horizons and the 1460-tick year golden runs assume. Owner: core/calendar.ts.
   * Sync: TICKS_PER_CROP_YEAR = DAYS_PER_CROP_YEAR * PHASES_PER_DAY; the clock
   * owns the four phase boundaries. Changing this breaks date conversions and
   * golden comparability.
   */
  export const DAYS_PER_CROP_YEAR = 365;

  /**
   * Phase boundaries in one simulated day; the clock owns the canonical four.
   *
   * Purpose: scales a crop year into addressable phase ends for attempt
   * horizons and sleep clamps. Owner: engine/clock.ts owns the phase list; this
   * mirror lives in core/calendar.ts. Sync: must equal the clock's phase count;
   * changing it changes TICKS_PER_CROP_YEAR and every golden run.
   */
  export const PHASES_PER_DAY = 4;

  /**
   * Number of phase-end ticks in one crop year (1460).
   *
   * Purpose: bounds attempt horizons, Night-close cadence and retention windows
   * without callers re-deriving the product. Owner: core/calendar.ts.
   * Sync: must stay DAYS_PER_CROP_YEAR * PHASES_PER_DAY; a change invalidates
   * golden hashes and all tick-addressed evidence.
   */
  export const TICKS_PER_CROP_YEAR = DAYS_PER_CROP_YEAR * PHASES_PER_DAY;
  ```

  Short in-place enrichments for `:25,27,29`:
  `/** Fixed March-to-February, no-leap crop-year month order; sync with CROP_YEAR_MONTHS. */`,
  `/** The four fixed three-month seasons returned by seasonForRunDay. */`,
  `/** Monday-first weekday order used by weekdayForRunDay; no host Date arithmetic. */`.

## F-03 — High — `CANONICAL_SYSTEM_ORDER` comparability Sync is at file level only

- **Evidence:** `engine/tick.ts:1-7` holds the real contract ("single choke
  point ... keep CANONICAL_SYSTEM_ORDER, standardSystemNames in systems.ts, and
  the facade/dispatcher assemblies consistent"). The symbol at `:15-38` has
  `// @lat:` backlinks at `:13-14` and a comment that opens
  "Shared canonical system order constant used across tick calculations", with
  useful nuance (clock advanced directly; scoring/observation are reporting
  passes) but no Purpose/Owner/Sync. `assertSameSystemSet` rejects missing/extra
  names (`:100-119`); `lat.md/design-decisions.md:17` names
  `standardSystemNames` as the expected-set contract.
- **Effect:** the hash/comparability obligation is ~14 lines above the constant
  and disconnected from its backlinks; an implementer editing the array has no
  local warning that a reorder breaks bit-identical replay.
- **Fix — PROPOSED replacement for `tick.ts:15-17` (keep both `@lat:` lines at
  `:13-14` in order):**

  ```ts
  /**
   * Fixed execution order of the sixteen tick systems.
   *
   * Purpose: the single order every caller runs so replays stay bit-identical;
   * `clock` is advanced directly by runTick, while `scoring` and `observation`
   * are reporting passes with no registered tick-system factory.
   * Owner: engine/tick.ts (this order); engine/systems.ts owns the expected set.
   * Sync: keep in lockstep with standardSystemNames and the facade/dispatcher
   * assemblies; reordering or subsetting fails assertSameSystemSet and breaks
   * golden comparability.
   */
  ```

  Companion short fixes: `TickSystemName` (`:37`) →
  `/** Union of the fixed tick slots; sync with CANONICAL_SYSTEM_ORDER. */`;
  `TickSystem` (`:47`) →
  `/** A phase-runner bound to one non-clock slot (`clock` is advanced by runTick). */`.

## F-04 — High — `createFinanceSystem` symbol comment loses the hash-order contract

- **Evidence:** `engine/finance-system.ts:1-9` is the exemplar module header:
  "Purpose: composition root for the Night finance subsystems ... Owner:
  engine/finance/ (subsystems) + this composer. Sync: subsystem order here is
  ledger-posting order and therefore hash order; do not reorder without a
  golden-hash review." The `@lat:` hash-order + night-settlement backlinks are
  at `:72-73`, immediately above the symbol comment at `:74`:
  `/** Finance system: nightly household draw, interest, insurance, leases, tax, and upkeep. */`.
  Ten `finance/` subsystem modules (plus consultation, manure storage, market
  rhythm and strip trials) are imported and sequenced into ~30 night calls at
  `:13-56,98-133`; on day 365 the tax audit deliberately runs *after* patronage
  so coop cash is in measured income (`:98-116`) — itself an order-sensitive
  rule a symbol-level comment should hint at.
- **Effect:** the sentence that prevents a catastrophic comparability break
  (reordering ledger posts) is ~66 lines from the function and its backlink. A
  reader at the symbol sees only a list of subsystems.
- **Fix — PROPOSED replacement for `finance-system.ts:74` (keep backlinks
  `:72-73` verbatim above it):**

  ```ts
  /**
   * Night finance composer — household, lending, insurance, leases, tax and
   * upkeep subsystems in fixed historical order.
   *
   * Purpose: the only place Night-close obligations are sequenced into ledger
   * postings; callers rely on that order for reproducible balances, NAV and
   * state hashes. Owner: engine/finance/ subsystems plus this composer.
   * Sync: subsystem order here is ledger-posting order and therefore hash
   * order; do not reorder without a golden-hash review, and keep the finance/
   * night modules in step.
   */
  ```

## F-05 — Medium-High — ruleset/fidelity gates lack comparability Sync

- **Evidence:** `engine/run-config.ts:44-45` backlinks; `:46` `/** Legacy-identical
  spatial defaults for \`standard\` (no zones, no grid). */`; `:53` "Full-fidelity
  defaults for realism_v1 (zones + 1m grid)"; `:67` `/** Parses a ruleset id,
  failing closed on unknown values. */`; `:75` "Parses a grid cell size in
  metres."; `:84` "Parses a livestock fidelity level." Implementation:
  `VALID_RULESETS = {'standard','realism_v1'}` (`:60`), `VALID_LIVESTOCK` (`:61-65`),
  inline 1|5|10 guards (`:76-82,106-108`), and base selection (`:104`).
  `lat.md/design-decisions.md#Realism behind data presence` and `README.md:14`
  state standard runs stay legacy-identical and rulesets must not be mixed.
- **Effect:** these are trust-boundary gates that decide whether realism state
  allocates; a thin comment does not warn that the accepted strings, the metre
  unit, or the "never mix on one leaderboard" rule are load-bearing.
- **Fix — PROPOSED replacements in `run-config.ts` (keep `:44-45` backlinks):**

  ```ts
  /**
   * Legacy-identical spatial defaults for `standard`: no zones, no grid.
   *
   * Purpose: the absence-of-data contract that keeps standard runs hash-identical
   * with or without realism code. Owner: engine/run-config.ts.
   * Sync: cellM is in metres; keep aligned with REALISM_SPATIAL and the --ruleset
   * / --cellM flags. Never mix rulesets on one leaderboard.
   */
  export const STANDARD_SPATIAL = { cellM: 10, zonesEnabled: false, gridEnabled: false } as const;

  /**
   * Parses the ruleset id at the CLI/trust boundary, failing closed.
   *
   * Purpose: decides which systems may allocate extended state, so a misspelled
   * ruleset can never silently yield a non-comparable run. Owner:
   * engine/run-config.ts. Sync: accept only 'standard' | 'realism_v1'
   * (VALID_RULESETS, the --ruleset flag); keep in step with the spatial defaults
   * and never mix rulesets on one leaderboard.
   */
  export function parseRulesetId(value: string): RulesetId { ... }

  /**
   * Parses the grid cell size in metres, failing closed.
   *
   * Purpose: bounds the opt-in spatial grid to published resolutions before it
   * reaches resolveSpatialConfig. Owner: engine/run-config.ts.
   * Sync: accept only 1 | 5 | 10 metres (--cellM, SpatialCellM and the inline
   * guards); realism_v1 defaults to 1 m, standard to 10 m with grid off.
   */
  export function parseSpatialCellM(value: string): SpatialCellM { ... }

  /**
   * Parses the livestock fidelity level, failing closed.
   *
   * Purpose: selects herd/cohort/individual detail before extended herd state is
   * allocated. Owner: engine/run-config.ts.
   * Sync: accept only 'herd' | 'cohort' | 'individual' (VALID_LIVESTOCK and the
   * --livestock-detail flag); standard runs must stay herd-identical.
   */
  export function parseLivestockDetail(value: string): LivestockDetail { ... }
  ```

  (`REALISM_SPATIAL` at `:53` gets the symmetric treatment: 1 m zones+grid on,
  owner run-config, sync to ruleset/grid config.) Bodies shown as `...` only to
  keep the proposal readable — no body change is proposed.

## F-06 — Medium-High — `buildObservation` hides its hash-order obligation

- **Evidence:** `engine/observe.ts:1064` is `// @lat:
  [[design-decisions#Design decisions#Hash order]]`; the comment at `:1065` is
  `/** Builds an agent-visible summary without exposing internal or operator-only state. */`;
  the function (`:1066-1072`) delegates to `buildObservationContext` and
  `buildObservationTail` from `observe-views.ts`, which sorts with
  `compareCodeUnits` at `observe-views.ts:618,711,743,1417,1448,1493,1838,1878`;
  `observe-alerts.ts:259,1094` does likewise. `core/canonical.ts:171-186`
  explicitly says use `compareCodeUnits`, never `localeCompare`, for anything
  reaching hashes/prompts/transcripts. `lat.md/design-decisions.md:29` states
  this obligation for `buildObservation`.
- **Effect:** the reader at the definition sees a privacy statement, not the
  determinism rule that the emitted arrays are sorted by code units because
  they reach hashes and leaderboards. The backlink is the only hint.
- **Fix — PROPOSED replacement for `observe.ts:1065` (keep backlink `:1064`):**

  ```ts
  /**
   * Builds the agent-visible observation without leaking internal state.
   *
   * Purpose: the single projection consumed by prompts, tools and scoring, so
   * it decides what the agent can see and must stay deterministic and bounded.
   * Owner: engine/observe.ts, with slice builders in observe-views.ts and
   * observe-alerts.ts. Sync: every emitted collection is ordered by code units
   * via core/canonical.ts#compareCodeUnits (never localeCompare) because those
   * arrays reach hashes, transcripts and leaderboards; keep the slice builders
   * and MAX_OBSERVED_NOTICES in step.
   */
  ```

## F-07 — Medium — stable code sets lack branch-on / parity Sync

- **Evidence:** `core/errors.ts:1` backlink; `:2-13` module doc is a throw-kind
  convention ("catch on the stable `code`, never on the message string");
  `ERROR_CODES` at `:14-54` has 39 codes with no code-set Purpose/Owner/Sync at
  the declaration; `ErrorCode` at `:56` is "Named error code variant used across
  errors."; `ERROR_MESSAGES` at `:60` is `Record<ErrorCode, string>` with one
  entry per code. `tools/tool-codes.ts:10-18` module header explains the
  inventory test; `CANONICAL_TOOL_ERROR_CODES` at `:22-34` has only
  "Canonical tool-error taxonomy (branch on these, not on legacy codes).";
  `CanonicalToolErrorCode` at `:36` is a generated restatement;
  `LEGACY_TOOL_CODE_ALIASES` at `:53-62`; boundary test
  `tests/unit/tools/boundary.test.ts:212-230` re-extracts `code: '...'`.
- **Effect:** the two stable vocabularies callers branch on do not state their
  parity obligations (one message per error code; every handler literal
  registered; legacy aliases normalized), so a typo or missing entry can drift
  out of sync with tests and agent-visible status mapping.
- **Fix — PROPOSED text (backlinks at `errors.ts:1` and `tool-codes.ts:20-21`
  unchanged):**

  1. `core/errors.ts` — append to the existing module JSDoc (do **not** add a
     second JSDoc block before the same declaration):

     ```ts
      * - bare Error: internal invariants that are never user input.
      *
      * Purpose: stable codes let callers branch on a rejection without parsing
      * message text. Owner: core/errors.ts. Sync: ERROR_MESSAGES must carry one
      * string per code (Record<ErrorCode, string>); FarmBenchError.code,
      * ToolResultCode and handler rejections all draw from this set.
      */
     ```

  2. `core/errors.ts:56` →
     `/** Union of stable protocol codes; sync with ERROR_CODES and ERROR_MESSAGES. */`

  3. `tools/tool-codes.ts:22` →

     ```ts
     /**
      * Canonical tool-error taxonomy — branch on these, not on legacy codes.
      *
      * Purpose: the small set consumers should switch on; legacy UNKNOWN_* values
      * are normalized here so an agent mistake is not scored as a harness fault.
      * Owner: the tool boundary (tools/tool-codes.ts). Sync: keep in step with
      * LEGACY_TOOL_CODE_ALIASES, TOOL_RESULT_CODES and the boundary inventory test
      * that re-extracts `code: '...'` literals from tools/**.
      */
     ```

  4. `tools/tool-codes.ts:36` →
     `/** Union of canonical branch-on codes; sync with CANONICAL_TOOL_ERROR_CODES. */`

## F-08 — Medium — physics/money/rule constants omit unit and status

- **Evidence:** enriched and boilerplate comments sit side by side:
  `engine/apiary-quality.ts:23` "Calibrated bloom foraging temperature band
  (C)." vs `:25,27` "Shared forage max bloom temp c / optimal max temp c
  constant used across apiary quality calculations." for the same band;
  `engine/elevator.ts:21,29,33-38` give publication/provisional context while
  `:23,31` are "Shared pounds per short ton ..." / "Shared elevator operating
  hours per day ..." boilerplate; `engine/crop-valuation.ts:5,9` name provisional
  fractions but say nothing about units; `core/units.ts:166` cites a plan
  equation for the 1.8 GDD scale but omits the "never add 32" Sync stated in
  `lat.md/core-primitives.md:23`.
- **Effect:** a reader cannot tell whether `38` is calibrated Celsius, whether
  `0.2` is a fraction of gross, or whether the 1.8 factor is a pure scale. That
  is exactly the misuse risk spec step 4 targets.
- **Fix — PROPOSED replacements (units/status only; values unchanged):**

  ```ts
  // engine/apiary-quality.ts:25
  /**
   * Upper end of the calibrated bloom-foraging temperature band (degrees C).
   * Owner: engine/apiary-quality.ts. Sync: keep in band with
   * FORAGE_MIN_BLOOM_TEMP_C (12 C) and FORAGE_OPTIMAL_MAX_TEMP_C (32 C); the
   * bee forage path consumes all three.
   */
  // engine/apiary-quality.ts:27
  /**
   * Optimal upper foraging temperature (degrees C, calibrated).
   * Owner: engine/apiary-quality.ts. Sync: must stay below FORAGE_MAX_BLOOM_TEMP_C
   * (38 C) and above FORAGE_MIN_BLOOM_TEMP_C (12 C).
   */

  // engine/crop-valuation.ts:5
  /**
   * Provisional harvest-cost share of gross crop value (0.2, unitless).
   * Owner: engine/crop-valuation.ts. Sync: provisional until calibrated; keep
   * distinct from PROVISIONAL_SEED_COST_SHARE and the catalog economics rates.
   */
  // engine/crop-valuation.ts:9
  /**
   * Provisional haircut applied to standing (unharvested) crop value (0.85).
   * Owner: engine/crop-valuation.ts. Sync: unitless multiplier of gross; must
   * stay below 1 and in step with the harvest-cost share above.
   */

  // engine/elevator.ts:18
  /**
   * Provisional grain-drying charge in cents per bushel (8).
   * Owner: engine/elevator.ts. Sync: cents/bu, provisional; keep consistent with
   * the scale-ticket grade discounts and the published 56/60 lb test weights.
   */
  // engine/elevator.ts:23
  /**
   * Pounds in one short ton (2,000 lb, published).
   * Owner: engine/elevator.ts. Sync: derives TRUCK_PAYLOAD_LB from the 25-short-ton
   * truck limit; do not confuse with the 56/60 lb-per-bushel test weights.
   */

  // core/units.ts:166
  /**
   * Fahrenheit degree-days per Celsius degree-day (scale factor 1.8, no offset).
   * Owner: core/units.ts. Sync: multiply only — never add/subtract 32 as
   * celsiusToFahrenheit does for absolute temperature; canonical GDD is C-days.
   */
  ```

## F-09 — Medium — systematic boilerplate needs triage, not a bulk rewrite

- **Evidence:** read-only counts in `src/farmbench/**/*.ts`: 135 "Named ... used
  across", 245 "Shared ... used across", 578 "Structured ... exchanged between",
  718 verb one-liners (~1,676 total of ~18,095 comment lines). Distribution is
  engine 150 files, tools 55, runner 29, validity 17; `core/` has only 6 files
  but holds the highest-risk vocabulary owners.
- **Effect:** treating all 1,676 as equal would flood the diff with low-value
  churn and risks touching comments that already carry enough intent through
  their name plus `@lat:` link. Conversely, ignoring the pattern leaves most
  constants unexplained at the point of definition.
- **Fix — PROPOSED policy (documentation only):**
  1. Priority 1: the nine section-4 symbols (F-01…F-07) and the physics/money
     constants in F-08 — these own vocabulary, ordering or units.
  2. Priority 2: other exported constants whose value is a rule, rate, unit or
     calibrated band; enrich with at least the Sync unit/status, reusing the
     established enriched siblings as templates.
  3. Priority 3: leave self-describing type aliases/interfaces
     ("Structured X exchanged between Y callers") as-is when the `@lat:` link
     already carries the domain; adding filler there reduces signal.
  4. Never delete a comment; keep `// @lat:` adjacency; do not add
     control-flow-restating comments (spec §5).
  5. This audit enriches nothing itself — all fixes are proposals.

## F-10 — Medium — validation baseline is red (lint CRLF; lat tooling unavailable)

- **Evidence:** `/workspace/.tools/bun run lint` → `biome check src tests
  scripts`, `Checked 1183 files in 3s. No fixes applied. Found 42 errors.`,
  exit 1. Format diagnostics hit `src/farmbench/core/calendar.ts`,
  `canonical.ts`, `errors.ts`, `money.ts`, `units.ts`; `grep -qU $'\r'` confirms
  CR characters in all five while `biome.json:8` sets `"lineEnding": "lf"`.
  15 `noShadow` diagnostics are warn-level (`biome.json:27`). `bun run types`
  → `tsc --noEmit`, exit 0. `lat` is absent from PATH; the lat MCP `lat_check`
  returns "Check failed" and all `lat_locate`/`lat_section`/`lat_refs` queries
  (including known sections) return empty.
- **Effect:** an implementation of F-01/F-02/F-07/F-08 in those five core files
  cannot reach a green lint gate unless the CRLF→LF normalization is included;
  `lat check` cannot currently certify backlinks in this environment.
- **Fix — PROPOSED (for the later implementation request, not performed here):**
  1. Normalize line endings to LF in the five core files as a mechanical format
     change (do not alter comment content beyond the proposed rewrites) and
     re-run `bun run lint` to 0 errors.
  2. Leave `noShadow` warnings for the benchmark scripts as a separate cleanup;
     they are not comment-related.
  3. Re-run `lat check` in an environment where the CLI/MCP tool works; until
     then use the direct backlink-target grep from
     [step-5-backlinks-intact.md](step-5-backlinks-intact.md) (11/11 targets
     resolved).
  4. Re-run `bun run check` last (it starts with lint, so it cannot pass while
     lint is red). No file was normalized in this audit.

## F-11 — Info (works) — coverage, backlinks and exemplars are intact

- **Evidence:** `catalog/schemas.ts:61-66` is the CONTRIBUTING worked example
  applied to `CropId`; `core/units.ts:6-12,21-27,38-43`,
  `engine/finance-system.ts:1-9`, `tools/tool-codes.ts:10-18,40-46`,
  `core/errors.ts:2-13`, `core/canonical.ts:174-186`,
  `engine/apiary-quality.ts:11-23` and `engine/crop-zones.ts:109` already carry
  Purpose/Owner/Sync or unit/calibration facts. All 11 section-4 `@lat:`
  backlinks resolve to real `lat.md/` sections (step 5). ~18,095 comment lines
  remain; zero deletions are proposed. `bun run types` passes.
- **Effect:** the refactor can raise intent quality without reducing coverage,
  changing behavior, or breaking the knowledge graph.
- **Fix:** none required. Preserve these blocks verbatim; use them as the style
  templates for F-01…F-08.

## Recommended fix order

1. **F-10 (mechanical prerequisite)** — normalize CRLF→LF in the five core
   files so lint can certify the comment edits that follow.
2. **F-01, F-02, F-03, F-04** — restore Purpose/Owner/Sync on the money,
   calendar, system-order and night-finance authorities the design docs cite.
3. **F-05, F-06** — restore the comparability/hash-order Sync on the ruleset
   gates and the observation projection.
4. **F-07, F-08** — stabilize the two code vocabularies and the
   unit/provisional status of physics/money constants.
5. **F-09** — apply the triage policy to further exported constants only after
   the section-4 set is merged.
6. Re-run lint, types, `lat check` and `bun run check`; F-11 needs no change.

## Analysis-only attestation

No repository file was created, edited, renamed or deleted outside
`code-quality/comment-enrichment/`. All quoted source lines, values and line
numbers were read from the working tree; all proposed comments are text above.
