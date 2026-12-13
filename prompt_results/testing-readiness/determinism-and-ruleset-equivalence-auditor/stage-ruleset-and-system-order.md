# Stage: ruleset contract and system order

Design intent from `lat.md/architecture.md` (Rulesets and comparability),
`lat.md/design-decisions.md` (Comparability contracts, Realism behind data
presence), `lat.md/simulation.md` (Tick ordering) and `lat.md/spatial-realism.md`.

## The ruleset-equivalence premise is stale

The audit prompt names `src/farmbench/engine/run-config.ts` symbols
`parseRulesetId`, `STANDARD_SPATIAL` and `REALISM_SPATIAL`, and a
`standard` vs `realism_v1` comparison. A repository-wide search finds **none of
those symbols** in `src/`, `tests/` or `scripts/`.

Current reality:

- `src/farmbench/engine/state/advanced-systems-state.ts:18`:
  `export type RulesetId = 'realism_v1';` - a one-value union.
- `src/farmbench/engine/run-config.ts:241`: `resolveRunConfig` always returns
  `rulesetId: 'realism_v1'`; there is no selection input.
- `src/farmbench/engine/run-config.ts:89-93`: `SPATIAL_DEFAULTS` is
  `{cellM: 1, zonesEnabled: true, gridEnabled: true}`.
- `src/farmbench/engine/run-config.ts:119-131`: `resolveSpatialConfig` still
  clamps a caller override to cell sizes 1/5/10 and accepts
  `zonesEnabled`/`gridEnabled` booleans, but the CLI exposes no such switch
  (`README.md:11-14`, `lat.md/architecture.md` Rulesets and comparability).
- `src/farmbench/engine/run-config.ts:135-147`: livestock detail defaults to
  `individual`.
- `src/farmbench/engine/systems.ts:77` takes a `_rulesetId` argument that is
  deliberately unused ("does not use it"), matching `lat.md/architecture.md`.
- `README.md:11-14` states there is one ruleset and no `--ruleset` flag.

So the "does realism code change `standard` physics" question has no live
subject: there is no secondary tier. What remains is legacy-shape compatibility.

## Legacy-identical absent keys

The comparability mechanism is canonical omission: `FarmState` is
`FarmCore & Partial<ExtendedFarmSystems>` (`state-model.md` Core and
extensions), absent extension keys are omitted from canonical JSON, and data
presence activates optional systems (`active-domains.ts#hasDomain`). Examples
verified in source:

- `src/farmbench/engine/spatial/grid-tick.ts#gridTickEnabled` returns false
  when a field lacks a grid ref or zones, and `applyGridTickToState` returns the
  state by reference in that case (`lat.md/spatial-internals.md`).
- `src/farmbench/engine/realism/zone-nav.ts#zoneCropValues` returns null when a
  field has no live zone stands, so scoring falls back to the field stand with
  no double count (`lat.md/engine-support.md`).
- `src/farmbench/engine/wildlife.ts#wildlifeFieldFactor` returns exactly 1
  without the optional field seam (`lat.md/precision-agronomy.md`).
- `src/farmbench/engine/sprayer-hygiene.ts` changeover is a no-op with no
  registered machine.

## Legacy states stamped `standard` are now rejected

`src/farmbench/engine/state/invariants-advanced-systems.ts:413` rejects any
persisted `rulesetId` other than `realism_v1` (unchanged from older code that
expected `standard` to enable no zones), and
`src/farmbench/persistence/run-manifest.ts:105-106` accepts only `undefined` or
`realism_v1` when verifying a manifest. A legacy archive that explicitly
stamped `rulesetId: 'standard'` therefore fails `assertStateInvariants` and
manifest verification rather than being migrated. States with no rulesetId
(undefined) still load. Reported as D-12-02.

## Single-mode escape at the library API

`resolveSpatialConfig` still honours `zonesEnabled: false`/`gridEnabled: false`
from a caller, and `createRun` forwards an optional spatial selection. The
invariant at `invariants-advanced-systems.ts:405-409` only checks that cell size
is 1/5/10 and that both flags are booleans - it does not pin the defaults. A
library caller can therefore build a `realism_v1` run with zones and grid
disabled, even though `lat.md/architecture.md` says every run uses the single
realism mode. The CLI cannot do it. Reported as D-12-03.

## System order is a hard contract

`src/farmbench/engine/tick.ts`:

- `#CANONICAL_SYSTEM_ORDER` (33-50) is 16 slots: clock, climate, events,
  scheduler, agronomy, livestock, apiary, aquaculture, machinery, labor,
  markets, supplyShocks, competitors, finance, scoring, observation.
- `#runTick` (87-120) asserts the expected set first when supplied, validates
  order, advances the clock, passes `completedClock`, runs systems in order and
  finally checks invariants (unless a validated Night-close cadence skipped
  them).
- `#assertSameSystemSet` (127-141) compares names and throws listing missing
  and extra systems; `#validateSystemOrder` (144-163) rejects unknown,
  duplicate or out-of-order names, and rejects `clock` as a runnable system.
- `src/farmbench/engine/systems.ts#standardSystemNames` (142-160) is the
  expected-set authority; `#createStandardSystems` (163-229) is the only
  assembler, and `src/farmbench/engine/facade.ts#endPhase` (301-351) asserts it
  when no explicit system list is supplied.

Explicitly supplied system lists keep order validation only - the exact-set
assertion is deliberately skipped for custom callers (`facade.ts` doc,
291-300). No divergence was found.

## Probe guard

`src/farmbench/engine/authorized-probe.ts#mixedRulesetRejection` remains a
no-op defensive guard now that only one ruleset exists
(`lat.md/architecture.md`); it cannot reject a cross-ruleset probe because no
second ruleset id is representable.
