# Findings and fixes — named-constants extraction (v2, analysis-only)

Severity-ranked findings from a **fresh, source-verified, read-only** audit of
`src/farmbench/**` against the CURRENT tree. Prior audit output in
`code-quality/named-constants-extraction/` was consulted only as a light
cross-check; every claim below was re-verified against current source with the
`read`/`grep` tools. **No repository file was edited.** Every fix below is a
TEXT PROPOSAL for a later, separate implementation request. No live model
provider was used; no `--seed` reproduction changed state.

Grounding docs read first: all non-test `lat.md/*.md`, `README.md`,
`CONTRIBUTING.md`. Anchors used: `lat.md/design-decisions.md` (hash order,
comparability, resource discipline), `lat.md/core-primitives.md` (money, units,
calendar), `lat.md/catalog-domains.md` + `lat.md/catalog-loaders.md`
(estimate/low provenance), `lat.md/error-model.md` (closed code sets).

## Bottom line

The prior findings were only **partially** implemented: the *owner* modules and
some high-value call sites were enriched, but the bulk of the cross-module
extractions were not applied. Net state: 0 Critical, 3 High, 4 Medium,
3 Low, 2 Info findings in scope; 3 out-of-scope environment blockers.

| ID | Severity | Finding | Status vs prior audit |
|---|---|---|---|
| NCE-01 | **High** | Frozen `365` still re-inlined at ≥100 sites / >60 files; only `calendar.ts` and a handful of callers use `DAYS_PER_CROP_YEAR`. | Partial (owner fixed, callers not) |
| NCE-02 | **High** | Frozen `1460` / `4` still inline in catalog schema, scripted driver, cohort tick math and many day→tick conversions; only some callers and the grid alias use the owners. | Partial |
| NCE-03 | **High** | Sprayer-setup hard envelope is duplicated in two functions of one module and already disagrees on wind (soft `25` vs hard `40`). | Not fixed / newly highlighted |
| NCE-04 | **Medium** | Absolute-day ordinal still re-derived inline with two different coordinates; `water-rights.ts#absoluteDay` shadows the canonical name with one-based semantics and no owner comment. | Partial |
| NCE-05 | **Medium** | Apiary alert gates `0.7`, `0.4`, `50` remain inline after `MITE_HEALTH_DEBIT_THRESHOLD` was split into a one-constant leaf file; ownership is inconsistent. | Partial |
| NCE-06 | **Medium** | `apiary-quality.ts` provisional bands (temperature, drought, storage) still inline with no owner comment. | Not fixed |
| NCE-07 | **Medium** | Comment/error-string drift: named constants replaced in code but literals survive in prose (`weather.ts:298`, `grid-tick.ts:115`, `1-365` strings). | Newly introduced by partial fix |
| NCE-08 | **Low** | Stray `src/farmbench/engine/agronomy.ts.new` (45 KB, different hash) duplicates a module and its inline literals. | Newly introduced artifact |
| NCE-09 | **Low** | `bees-mite-constants.ts` has a one-line doc, not the Purpose/Owner/Sync comment required by `CONTRIBUTING.md`; `@lat:` link is one-way. | Newly introduced by partial fix |
| NCE-10 | **Low** | `events.ts` / `input-market.ts` mix named tick constants with bare `* 365` in adjacent expressions of the same function. | Partial |
| NCE-11 | **Info** | Verified-fixed items to preserve (credit cutoffs, astronomy constants, grid alias, §4 anchors, catalog provenance). | Fixed — keep frozen |
| NCE-12 | **Info** | Prior `0.25` re-inline in `apiaryAlerts` is gone; `WINTER_RISK_MITE_THRESHOLD` is now shared by both uses. | Fixed — keep frozen |

---

## IN-SCOPE FINDINGS

### NCE-01 — High — frozen `365` still re-inlined across the tree

**Evidence (source-verified):**
- Owner is now fully documented at `src/farmbench/core/calendar.ts:4-12`:
  `export const DAYS_PER_CROP_YEAR = 365;` with Purpose/Owner/Sync and a
  `// @lat: [[core-primitives#Core primitives#Calendar]]` backlink at `:1`.
- `grep` for `365` in `src/farmbench` reported **100 matches (more available)**.
  A per-file count (partially truncated by the EIO issue below) included
  `tools/registry/finance.ts` (21), `engine/certifications.ts` (14),
  `engine/lease-engine.ts` (10), `engine/markets.ts` (9),
  `engine/livestock-husbandry.ts` (8), `engine/bees.ts` (6),
  `engine/compliance.ts` (5), `engine/input-market.ts` (5),
  `engine/calibrated-weather.ts` (5).
- Directly verified call sites: `engine/compliance.ts:190,213,258,662,663`;
  `engine/agronomy.ts:194,342,347,377,382,386,469,470,477,494,497,499,504,679,786,1042,1088`;
  `engine/workforce.ts:284,291,337,341`; `engine/bees.ts:716,833,930`;
  `engine/events.ts:260,575`; `engine/input-market.ts:910,914,952`;
  `tools/registry-work-order-planting.ts:276,360,602`;
  `runner/scenario-library.ts:76,84,92,101,125,133,141,157,165,173,181,189,197,205,213,223,233,242,252`.
- Positive counterexamples already using the owner: `engine/clock.ts:2,92,93`,
  `engine/financial-report.ts:3,89,161`, `engine/community.ts:8,252`,
  `engine/credit.ts:9,649`, `validity/gates.ts:12`.

**Effect:** value is currently correct so no golden hash changes, but the
horizon rule lives in ~60 copies. A horizon edit or a single typo silently
diverges guards, catalog maxima, error text and day-ordinal math — exactly the
divergence this audit exists to stop.

**Proposed fix (text only):** import from the owning leaf and reference the
constant; build error text from it. Keep the literal only at the definition.
Do **not** change 365 or any arithmetic. Do not touch `catalog/data/**` JSON.

```ts
// engine/compliance.ts (before, :258)
if (!Number.isSafeInteger(clock.day) || clock.day < 1 || clock.day > 365) {
// after
import { DAYS_PER_CROP_YEAR } from '../core/calendar.ts';
if (!Number.isSafeInteger(clock.day) || clock.day < 1 || clock.day > DAYS_PER_CROP_YEAR) {
```
```ts
// engine/agronomy.ts (before, :477)
-0.4093 * Math.cos(((2 * Math.PI) / 365) * (dayOfYear + 10));
// after
-0.4093 * Math.cos(((2 * Math.PI) / DAYS_PER_CROP_YEAR) * (dayOfYear + 10));
```
```ts
// engine/timing-curves.ts (before, :508-509)
if (!Number.isInteger(value) || value < 1 || value > 365)
  throw new RangeError(`${label} must be an integer day within 1-365`);
// after
throw new RangeError(
  `${label} must be an integer day within 1-${DAYS_PER_CROP_YEAR}`);
```

Guardrail: `engine/lease-engine.ts:164` `LEASE_TERM_LENGTH_DAYS = 365` and
`:170` `LEASE_TERM_END_DAY = 365` are *named domain rules*, not stray literals;
do not delete them — optionally define them in terms of `DAYS_PER_CROP_YEAR`
only after proving the lease term is exactly the crop-year horizon.

### NCE-02 — High — frozen `1460` / `4` still re-inlined

**Evidence:**
- Owners: `core/calendar.ts:21` `PHASES_PER_DAY = 4`, `:30`
  `TICKS_PER_CROP_YEAR = DAYS_PER_CROP_YEAR * PHASES_PER_DAY` (1460).
- Fixed examples: `engine/events.ts:3,137,255` and
  `engine/input-market.ts:4-6,858,898` now use `TICKS_PER_CROP_YEAR`;
  `engine/spatial/grid-tick.ts:116` now aliases it
  (`GRID_TICKS_PER_YEAR = TICKS_PER_CROP_YEAR`) with a backlink at `:114`.
- Still inline: `catalog/schemas.ts:550`
  `duration_ticks: Type.Integer({ minimum: 1, maximum: 1460 })`;
  `runner/dispatcher-scripted.ts:46` `const requestedSteps = years * 1460;`;
  `engine/livestock-cohorts.ts:121`
  `return yearIndex * 1_460 + (day - 1) * 4 + phaseIdx(phase);`;
  `engine/events.ts:335` `expiresAtTick: clock.ticks + durationDays * 4`;
  `engine/bees.ts:716` `(365 - nectarSeasonDays) * 4`, `:831` `1 / (7 * 4)`,
  `:1050` `elapsedTicks >= 2 * 4`, `:1057` `* rules.mite_treatment_days * 4`;
  `engine/crop-zones.ts:1376` `<= 21 * 4`;
  `engine/agronomy.ts:477` has the inline `365` (NCE-01).

**Effect:** `catalog/schemas.ts` is a load-time authority for event duration;
if the frozen year length changes, the schema silently keeps accepting 1460
ticks. `livestock-cohorts.ts#...` builds a tick address with its own private
`1_460`, independent of the calendar owner.

**Proposed fix (text only):**

```ts
// catalog/schemas.ts:550 (before)
duration_ticks: Type.Integer({ minimum: 1, maximum: 1460 }),
// after — core is a leaf, catalog -> core adds no cycle (verify with `bun run cycles`)
import { TICKS_PER_CROP_YEAR } from '../core/calendar.ts';
duration_ticks: Type.Integer({ minimum: 1, maximum: TICKS_PER_CROP_YEAR }),
```
```ts
// runner/dispatcher-scripted.ts:46
const requestedSteps = years * TICKS_PER_CROP_YEAR;
// engine/livestock-cohorts.ts:121
return yearIndex * TICKS_PER_CROP_YEAR + (day - 1) * PHASES_PER_DAY + phaseIdx(phase);
// engine/events.ts:335
expiresAtTick: clock.ticks + durationDays * PHASES_PER_DAY;
```
Preserve `1460`, `4`, branch order and every formula exactly. `GRID_TICKS_PER_YEAR`
must **remain** as the published spatial symbol (now an alias) — do not delete it.

### NCE-03 — High — duplicated sprayer hard envelope, already divergent

**Evidence:** `engine/application-constraints.ts` expresses the same "setup is
physically out of bounds" rule twice:
- `sprayerSetup...` factor function `:867-898`: pressure `<15 || >120`,
  boom `<0.3 || >1.5` (`:874`), water `<20 || >400`, travel `<2 || >16`,
  soft wind `>25`.
- `sprayerSetupOutOfBounds` `:904-929`: pressure `<15 || >120`,
  boom `<0.3 || >1.5` (`:910-911`), water `<20 || >400`, travel `<2 || >16`,
  hard wind `>40`.

The four hard bands are duplicated verbatim; wind is **not** consistent between
the two expressions (soft degradation at 25 vs hard rejection at 40). `lat.md/compliance-trade.md#Application label checks` names `DRIFT_MIN_WIND_MPH` as the label wind authority, not these setup bands.

**Effect:** changing one hard band for a label revision leaves the other stale;
"out of bounds" and "degraded" already disagree about wind, so a reader cannot
tell which is authoritative. This is the strongest remaining silent-divergence
risk found in this pass.

**Proposed fix (text only):** define one frozen table in the owning module and
reference it from both functions; keep the distinct soft/hard wind rules as
*two differently named constants* (do not merge them).

```ts
// engine/application-constraints.ts (new, near the other published tables)
/**
 * Hard physical setup envelope; Owner: engine/application-constraints.ts.
 * Sync: duplicated by sprayerSetupOutOfBounds and the setup-factor function —
 * both must read this table. Units: psi / m / L per acre / kph. Provisional.
 */
const SPRAYER_SETUP_HARD_BOUNDS = Object.freeze({
  pressurePsiMin: 15, pressurePsiMax: 120,
  boomHeightMinM: 0.3, boomHeightMaxM: 1.5,
  waterVolumeMinLPerAcre: 20, waterVolumeMaxLPerAcre: 400,
  travelSpeedMinKph: 2, travelSpeedMaxKph: 16,
  windMaxKphOutOfBounds: 40,
});
const SPRAYER_SETUP_SOFT_WIND_KPH = 25; // distinct rule, not merged
```
Then replace `:867/:874/:881/:891/:898` and `:906/:910-911/:917/:924/:927`
with lookups against the table. Preserve all returned factors (`0.5`, `0.85`,
`0.9`, `0.4`) exactly; optionally name them after the table is in place.

### NCE-04 — Medium — absolute-day coordinate still re-derived and shadowed

**Evidence:** canonical helper is `core/calendar.ts:94-102`
`absoluteRunDay(yearIndex, day) = yearIndex * DAYS_PER_CROP_YEAR + day - 1`
(backlink at `:87`, documented in `lat.md/simulation#Simulation core#Absolute day and horizons`). Verified bypasses:
- zero-based form: `engine/compliance.ts:662-663`
  (`yearIndex * 365 + (day - 1)`), `engine/financial-report.ts:89,161`
  (already uses `DAYS_PER_CROP_YEAR`), `engine/info-state.ts:200,209,218,228`
  (`+ day - 1`).
- one-based form: `engine/workforce.ts:284,291,337,341`,
  `engine/water-rights.ts:570-572`
  (`function absoluteDay(yearIndex, day) { return yearIndex * 365 + day; }`),
  `engine/livestock-husbandry.ts:101,964,968,1094,1099,1163,1277`,
  `engine/farm-plan.ts:180` (local `absoluteDay`),
  `engine/finance/obligations-night.ts:60,73,246,247`,
  `engine/herd-work.ts:131-132,462,472`.

`credit.ts:9` now imports `absoluteRunDay` but the many one-based callers were
not migrated.

**Effect:** two coordinates with the same informal name; `water-rights.ts` and
`farm-plan.ts` shadow `absoluteDay` with one-based semantics. Converting them
blindly to `absoluteRunDay` would shift every deadline by one day — a behavior
change, forbidden by this audit.

**Proposed fix (text only):** at zero-based sites call `absoluteRunDay`; at
one-based sites keep `+ day` semantics, replace `365` with
`DAYS_PER_CROP_YEAR`, and add a Purpose/Owner/Sync comment on
`water-rights.ts#absoluteDay` and `farm-plan.ts`'s local helper stating they
are **one-based** and distinct from the zero-based canonical helper. No numeric
or branch change.

```ts
// engine/water-rights.ts:569-572 (before)
/** Absolute day used for persisted burst deadlines and activity checks. */
function absoluteDay(yearIndex: number, day: number): number {
  return yearIndex * 365 + day;
}
// after
/**
 * One-based persisted-day ordinal for burst deadlines and activity checks.
 * Purpose: compares deadlines already stored one-based on TermLoanState.
 * Owner: engine/water-rights.ts. Sync: NOT the zero-based core absoluteRunDay;
 * replacing with it would shift every deadline by one day.
 */
function absoluteDay(yearIndex: number, day: number): number {
  return yearIndex * DAYS_PER_CROP_YEAR + day;
}
```

### NCE-05 — Medium — apiary alert thresholds still inline; ownership split

**Evidence:** `engine/bees-mite-constants.ts:4` now holds
`MITE_HEALTH_DEBIT_THRESHOLD = 0.5`, imported at `bees.ts:21`, used at `:302`
and :641 (message now computed as
`${Math.round(MITE_HEALTH_DEBIT_THRESHOLD * 100)}%`, fixing the prior drifted
"50%" text). `WINTER_RISK_MITE_THRESHOLD = 0.25` at `bees.ts:202` is used at
`:225` and `:637`. Still inline in `apiaryAlerts`: `0.7` at `:637`,
`0.4` at `:642`, `50` health gate at `:628`, `-5`/`+1` health deltas at
`:303-304`. `lat.md/livestock.md#Apiary` documents mites as provisional,
catalog-backed data — none of these may be labelled calibrated.

**Effect:** the treatment-alert rule still has unnamed gates, and one mite
rule lives in a new leaf file while its siblings live in `bees.ts` with no
explanation of the boundary.

**Proposed fix (text only):** name the remaining gates **in the owning module**
(`bees.ts`) and keep them distinct unless proven identical to the winter-risk
threshold; enrich `bees-mite-constants.ts` (NCE-09) rather than scattering more
one-constant files. Do not change 0.25/0.5/0.7/0.4/50 or the `-5`/`+1` deltas.

```ts
// bees.ts (proposed additions, with Purpose/Owner/Sync + provisional status)
const VARROA_SEASON_ALERT_FLOOR = 0.7;
const MITE_ALERT_HIGH_SEVERITY_THRESHOLD = 0.4;
const APIARY_HEALTH_ALERT_FLOOR_PCT = 50;
// :637 / :642 / :628 then reference these names.
```
Do **not** reuse `WINTER_RISK_MITE_THRESHOLD` at `:637` on similarity alone:
winter-risk classification and treatment alert are different rules; the prior
audit already left them separate.

### NCE-06 — Medium — apiary-quality provisional bands still inline

**Evidence:** `engine/apiary-quality.ts:97` thermal band
`0.5 + 0.5 * ... (5, 20)`; `:104` drought floor `Math.max(0.3, 1 - 0.7 * ...)`;
`:229-239` storage loss caps `30`, `0.5`, `65`, `0.4`, `18.6`, `5`, `20`.
Neighbours are already named (`FORAGE_MIN_BLOOM_TEMP_C`,
`SMOKE_TAINT_ONSET_INDEX`, `VARROA_WINTER_GROWTH_FLOOR`). `lat.md/livestock.md#Apiary` and `lat.md/catalog-domains.md#Registers and realism data` classify these as provisional estimate/low values.

**Proposed fix (text only):** extract per distinct rule with units and
provisional status, e.g. `HONEY_STORAGE_HEAT_LOSS_CAP_PCT = 10`,
`HONEY_STORAGE_HUMIDITY_LOSS_CAP_PCT = 15`,
`HIVE_SITE_MAX_WIND_MS = 4` (only after re-reading the wind/frost bands in the
current file; EIO prevented a fresh read of that range in this pass). Do not
promote any to "calibrated"; do not merge the heat and humidity caps.

### NCE-07 — Medium — prose/literal drift introduced by the partial fix

**Evidence:**
- `engine/weather.ts:298` comment says
  `Mean clear-sky sine envelope, 8 + 12 * mean(sin) over a 365-day year` while
  the code at `:311` uses `DAYS_PER_CROP_YEAR` and `:299` encodes the mean as
  `8 + 24 / Math.PI` (algebraically equal to `8 + 12 * (2/π)` — value correct).
- `engine/spatial/grid-tick.ts:115` comment says
  `Ticks per crop year (4 phases x 365 days)` while `:116` is now an alias of
  `TICKS_PER_CROP_YEAR`.
- Error strings still hardcode the horizon, e.g. `engine/timing-curves.ts:509`
  `1-365`, `engine/agronomy.ts:470,499` `1-365`, `engine/elevator.ts:643`
  `between 1 and 365`.

**Effect:** the same rule is printed to agents in words and computed from a
constant; a horizon edit makes messages lie while physics stays correct.

**Proposed fix (text only):** make prose reference the constant name rather
than a copied number (templated strings for user-visible ranges; comments say
"the frozen crop-year length" instead of `365`). No value change.

### NCE-08 — Low — stray duplicate module `agronomy.ts.new`

**Evidence:** `src/farmbench/engine/agronomy.ts.new` exists (45,249 bytes,
mtime Nov 22) beside `agronomy.ts` (45,854 bytes, mtime Nov 24);
`diff -q` reports they differ; md5 `029d60ca...` vs `b6a4bde4...`. It contains
its own inline literals, e.g. `:431`
`-0.4093 * Math.cos(((2 * Math.PI) / 365) * (dayOfYear + 10))`.

**Effect:** dead source-shaped artifact with a slightly different rule set; a
reader or a bulk grep can extract the wrong copy, and it defeats a clean
"one owner per rule" audit. Not compiled (`.new` suffix), so no runtime impact.

**Proposed fix (text only):** after confirming it is untracked/unreferenced
(`git -c safe.directory=/workspace/farmer-bench ls-files --error-unmatch ...`;
git is currently EIO-blocked), delete the artifact and re-run the literal
inventory so only the live module is in scope. **No other file changes.**

### NCE-09 — Low — new constant file lacks required comment enrichment

**Evidence:** `engine/bees-mite-constants.ts` is four lines: a one-line
`/** Provisional mite-load gate ... */`, a `// @lat:` backlink, and the export.
`CONTRIBUTING.md#Documentation comments` requires Purpose / Owner / Sync and
says a comment that merely paraphrases the name must be enriched, not deleted.
The `lat.md/livestock.md#Apiary` doc does not link back to the constant (the
`@lat:` is one-way).

**Proposed fix (text only):** enrich in place, keeping the backlink:

```ts
/**
 * Provisional mite-load gate that applies a health debit to a colony.
 * Purpose: shared by updateColony's health debit and apiaryAlerts' damage text.
 * Owner: engine/bees-mite-constants.ts (leaf) — keep distinct from the
 * winter-risk and treatment-alert gates in bees.ts.
 * Sync: fraction 0..1; provisional estimate/low, not calibrated; the alert text
 * derives its percent from this value.
 */
// @lat: [[livestock#Livestock and apiary#Apiary]]
export const MITE_HEALTH_DEBIT_THRESHOLD = 0.5;
```

### NCE-10 — Low — mixed named/inline constants within one function

**Evidence:** `engine/events.ts` uses `TICKS_PER_CROP_YEAR` at `:137/:255` but
still `* 365` at `:260/:575` and `* 4` at `:335`.
`engine/input-market.ts` uses `TICKS_PER_CROP_YEAR`/`PHASES_PER_DAY` at
`:858/:898` and `DAYS_PER_CROP_YEAR` at `:894/:896`, but `* 365` at
`:910/:914/:952` — adjacent expressions of the same module.

**Proposed fix (text only):** in each cited line, replace the literal with the
already-imported owner for that rule; do not change the arithmetic or the
semantics of day-ordinal (one-based) expressions.

### NCE-11 — Info — verified-fixed items: preserve, do not re-inline

- `core/calendar.ts:12,21,30,51,56,61,66,71-72` — all frozen calendar/astronomy
  constants named with Purpose/Owner/Sync; internal call sites use them
  (`:98,:163,:179,:184-187,:198,:235,:248,:251`).
- `engine/weather.ts:277,299,301,307,311-315` — convective extent, clear-sky
  mean/cloud factor and solar floor named; `MIN_CLEAR_SKY_SOLAR_MJ` used at `:313`.
- `engine/credit.ts:340-348,365-375` — `CREDIT_RATING_CUTOFFS` frozen record with
  all seven provisional cutoffs, referenced by both rating tiers.
- `engine/spatial/grid-tick.ts:116` — `GRID_TICKS_PER_YEAR` retained as a public
  alias of `TICKS_PER_CROP_YEAR`.
- §4 anchors still named and closed: `engine/clock.ts:20` `PHASE_WINDOWS`,
  `engine/tick.ts:26` `CANONICAL_SYSTEM_ORDER`, `core/rng.ts:7` `RNG_STREAMS`,
  `core/errors.ts#ERROR_CODES`, `tools/tool-codes.ts:31`
  `CANONICAL_TOOL_ERROR_CODES`, `validity/gates.ts:12` alias.
- Catalog provenance intact: `catalog/data/equipment.json:24-26` and
  `competitors.json:16,29,42` still carry `"source": "estimate"` /
  `"confidence": "low"`. Do not promote any to code-level truth.

### NCE-12 — Info — apiary `0.25` re-inline removed

`bees.ts:202` `WINTER_RISK_MITE_THRESHOLD = 0.25` is now used at both `:225`
and `:637`; the prior duplicate inline at the old `apiaryAlerts` line is gone.
Keep it that way; do not re-inline and do not merge with the treatment-alert
gate without proof they are the same rule.

---

## OUT-OF-SCOPE BLOCKERS (environment, not findings about the code)

These prevented a clean validation run; none was caused by this audit and none
was "fixed" by modifying the repository (see `step6-validation.md` for raw output).

1. **Transient filesystem EIO** — many paths return `Input/output error` to
   `ls`, `grep`, `git`, `bun`, `tsc` and the `read` tool (e.g.
   `git -c safe.directory=/workspace/farmer-bench status` → `unable to access '.git/config': Input/output error`;
   `bun run types` → `env: 'node': Input/output error`). This also truncated the
   literal inventory and blocked a few targeted reads.
2. **`bun run reference:check` / `bun run types`** — fail with
   `error loading current directory / CouldntReadCurrentDirectory` (reference)
   and EIO on `node` (types). No golden/reference result could be re-proven here.
3. **`bun run lint` / `bun run check` / `lat check`** — `biome check src tests scripts`
   exits on `Input/output error (os error 5)`; `bun run check` reported
   `Script not found "check"` on one attempt although `package.json:15` defines
   it (cwd-read failure); `lat check` returns only `Check failed` with no
   diagnostics, and `lat locate` returns "No sections matching query".

## Recommended fix order (text-only implementation plan)

1. NCE-02 + NCE-01: route calendar literals through the owners; highest
   divergence risk, zero behavior change.
2. NCE-03: single hard-envelope table; keeps two distinct wind rules.
3. NCE-04: zero-based sites → `absoluteRunDay`; document one-based sites.
4. NCE-05 + NCE-06 + NCE-07: name remaining provisional gates; fix prose.
5. NCE-08 + NCE-09 + NCE-10: housekeeping and consistency.
6. NCE-11 + NCE-12: preserve exactly; no edits.

After each step re-run `bun run types`, `bun run lint`, `bun run check`,
`bun run reference:check`, `lat check` and assert identical output/hashes.
