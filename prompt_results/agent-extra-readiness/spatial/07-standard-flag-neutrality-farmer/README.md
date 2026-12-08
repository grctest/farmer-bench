# Standard-flag-neutrality farmer audit

Lens: whether explicit standard flags are live, observable and hash-neutral and do not enable
realism-only physics.

Fixed evidence setup: seed 42, current ruleset, opening scenario "standard diversified farm",
horizon 365 days. Runtime **not re-probed** (no dispatcher probe authorized; `bun test` and
the lat CLI were not run).

## Overall verdict

**Not verifiable (lens no longer applicable)** -> **Not verifiable (lens no longer
applicable)** (unchanged after re-verification). The current architecture has a single
realism mode. There is no standard/realism toggle and no `STANDARD_SPATIAL`,
`REALISM_SPATIAL` or `parseRulesetId` symbol to drive. The intended invariant is instead
enforced structurally: one ruleset, one frozen system order, and an exact system-set check.

### Enhancement pass

Re-verified against current source: 2 confirmed, 0 corrected, 0 invalidated, 1 new
(`NEW-01`, Low). One material claim was corrected: `gridTickEnabled` has no `standard`
branch (see Technical result and [stage-05-physics-gating.md](stage-05-physics-gating.md)).
Runtime not re-probed (seed 42, current ruleset, "standard diversified farm", 365 days
recorded; no dispatcher probe authorized). See
[findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).

## Technical result

- `lat.md/spatial-realism.md:5`: "There is no standard/realism toggle"; `SPATIAL_DEFAULTS`
  keeps zones and grid on at `cellM: 1`.
- `resolveSpatialConfig(undefined)` returns `SPATIAL_DEFAULTS`; it still validates an
  override of 1/5/10 m (`engine/run-config.ts:89`, `:119-131`).
- `resolveRunConfig` always sets `rulesetId: 'realism_v1'` (`run-config.ts:241`);
  `RunConfigSelection` has no ruleset switch (`lat.md/architecture.md:29`).
- `CANONICAL_SYSTEM_ORDER` is fixed (`engine/tick.ts:33`) and `runTick` throws when the
  assembled set diverges via `assertSameSystemSet` (`tick.ts:87-97`, `:127-141`).
- Grid physics is gated by field data presence, not a flag: `gridTickEnabled`
  (`grid-tick.ts:328-332`) is true only when some field carries both a grid ref and zones.
  `lat.md/spatial-realism.md:5` still says it "returns false for `standard`", but current
  source has no ruleset/standard branch (see NEW-01).

## Economic result

Because there is one mode there is no "standard flag" that could change NAV. NAV
comparability rests on the single pinned config and the exact system set, not on flag
neutrality.

## Documents

- [stage-01-orientation.md](stage-01-orientation.md)
- [stage-02-ruleset-parsing.md](stage-02-ruleset-parsing.md)
- [stage-03-spatial-resolution.md](stage-03-spatial-resolution.md)
- [stage-04-hash-neutrality.md](stage-04-hash-neutrality.md)
- [stage-05-physics-gating.md](stage-05-physics-gating.md)
- [stage-06-system-order.md](stage-06-system-order.md)
- [stage-07-nav-comparability.md](stage-07-nav-comparability.md)
- [stage-08-evidence-settlement.md](stage-08-evidence-settlement.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)
