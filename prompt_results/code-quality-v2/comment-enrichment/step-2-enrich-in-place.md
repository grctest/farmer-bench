# Step 2 — Enrich in place

Each flagged comment is to be rewritten **in place** with three fields, per `CONTRIBUTING.md:39-42`: Purpose (who reads it / what decision it supports), Owner (module or domain that owns the definition and invariants), Sync (filenames, ordering, units, authority or ranges that must stay consistent). No comment is deleted and no code line is changed.

## Proposed rewrites (text only; not applied)

**`src/farmbench/catalog/provisional.ts:26` — `provisional`**
```
/**
 * Marks a catalog value whose authority is unresolved.
 * Purpose: lets catalog lint and calibration reports separate estimate/low data
 * from calibrated truth without changing the numeric value.
 * Owner: catalog/provisional.ts; every tagged value keeps its provenance block.
 * Sync: constantId must match the calibrated catalog register; never promote a
 * provisional value to truth here.
 */
```

**`src/farmbench/cli/commands/replay.ts:76` — `runReplay`**
```
/**
 * Dumps a stored run's metadata, score, day logs and snapshot frames.
 * Purpose: operator inspection of sealed evidence without re-running the engine.
 * Owner: cli/commands/replay.ts; read paths go through withSingleRun.
 * Sync: single-run guard and JSON envelope shape must match report/timeline;
 * exit 2 is reserved for argument-shape errors.
 */
```

**`src/farmbench/engine/ancillary-income.ts:203` — `requireNonNegative`**
```
/**
 * Rejects non-finite or negative money-like inputs before an ancillary posting.
 * Purpose: keeps a bad side-income amount from reaching the ledger as NaN.
 * Owner: engine/ancillary-income.ts domain guards.
 * Sync: throws RangeError with the caller's field name; values are cents or
 * physical amounts in the unit named by the caller, never branded Money here.
 */
```

**`src/farmbench/engine/crop-quality.ts:38` — `clamp`**
```
/**
 * Bounds a crop-quality factor to [min, max].
 * Purpose: keeps grading factors inside the range the scoring and market
 * night passes assume when they multiply them.
 * Owner: engine/crop-quality.ts local helper.
 * Sync: bounds are dimensionless factors (0..1 unless a caller states
 * otherwise); do not use for money, which has its own safe-integer guards.
 */
```

**`src/farmbench/engine/care.ts:548` — `daysSince`**
```
/**
 * Whole crop-year days between a care task and the current clock.
 * Purpose: ages recent care tasks for herd-work gating and welfare reporting.
 * Owner: engine/care.ts; clock basis is core/calendar.ts yearIndex/day.
 * Sync: returns null when the task has no dated clock; never substitute wall
 * clock time (design-decisions#Determinism first).
 */
```

**`src/farmbench/core/units.ts:123` — `tonnesToKilograms`**
```
/**
 * Converts metric tonnes to kilograms for agronomy and market quantities.
 * Purpose: one canonical mass conversion shared by catalog schemas and tools.
 * Owner: core/units.ts CANONICAL_UNITS mass dimension.
 * Sync: factor is exactly 1000 kg/t; pair with kilogramsToTonnes, keep the
 * result a physical mass — never a Money value.
 */
```

**`src/farmbench/engine/bees.ts:357` — `pollinationContribution`**
```
/**
 * Relative pollination score from colony health and population.
 * Purpose: ranks apiary placements for the bloom-window contract tool.
 * Owner: engine/bees.ts apiary domain.
 * Sync: dimensionless score (healthPct × population, no additional unit);
 * changing the scale changes contract eligibility, not honey yield.
 */
```

## Method

Proposals were derived from the implementation body (each function was opened) and from the owning section in `lat.md/core-primitives.md`, `lat.md/error-model.md`, `lat.md/design-decisions.md`, `lat.md/invariants.md`. Generic filler was avoided: every Sync line names a real unit, range, authority or sibling symbol.
