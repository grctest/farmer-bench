# Stage 1 - Ruleset parity

**Question:** does enabling zones and grid leave the canonical hash and opening/final NAV
unchanged for `standard`?

**Short answer:** there is no `standard` ruleset to compare against. The engine runs one
pinned realism mode, and the only parity check builds a synthetic "standard" control by
deleting a subset of realism-owned keys from a realism state while keeping the realism run
config. The check is also confined to an optional self-check command, not the release path.

Probe substitute (operator constraint: no tests/benchmarks): the live-caller chain below is
the evidence instead of a `--seed 1` dispatcher probe.

## Contract read from the docs

- `lat.md/architecture.md:43-51` - one pinned realism system set, one seed-addressed RNG,
  one leaderboard; `RunConfigSelection` has no ruleset switch and `resolveRunConfig` always
  resolves `rulesetId: 'realism_v1'`.
- `lat.md/design-decisions.md:47-55` - the engine runs one realism mode (1 m zones and grid,
  individual livestock); every run carries the same config stamp; absent extended keys are
  omitted canonically, so an unallocated realism field is indistinguishable in the hash from
  the legacy shape.
- `lat.md/spatial-realism.md:5` - "There is no standard/realism toggle"; `gridTickEnabled`
  returns false for `standard` and otherwise requires a field carrying both a grid ref and
  zones.
- `lat.md/engine-support.md:69-75` - zone readers exist so a partial pass is never silent,
  and `zoneCropValues` returns null when there are no live zone stands so scoring falls back
  to the field stand with no double count, "which is what keeps standard NAV identical with
  or without realism code".
- `lat.md/validity.md:19-25` - performance and calibration are budgeted separately from the
  publication gates; `lat.md/validity.md:57-63` describes the profile evidence.

So the intended contract is: realism data may be present, but it must not change the farm
truth a legacy/standard reader sees, and it must not change NAV. The repository no longer has
a `standard` code path that could produce the reference side of that comparison.

## What works

- `src/farmbench/engine/spatial/grid-tick.ts#gridTickEnabled` (`:606-610`) is data-presence
  based: no field with both `gridRef` and `zones` means no grid work.
- `#applyGridTickToState` (`:1570-1581`) returns the input state **by reference** when
  `gridTickEnabled` is false, so a state with no realism data is untouched.
- `src/farmbench/validity/performance.ts#standardParityProjection` (`:395-405`) copies fields
  and deletes realism-owned keys instead of mutating the opening state.
- `#checkRulesetParity` (`:434-486`) reports every input and output (hashes, both NAV pairs,
  domain flag) rather than a bare boolean, and `pass` requires `realismDomainsActive`, hash
  equality and NAV equality, so it cannot pass vacuously when no realism domain is present.
- `#RULESET_PARITY_DEFAULT_TICKS` is 4, exactly one day (morning/afternoon/evening/night), so
  the Night close is included once.

## What is broken or missing

| Id | Finding | Severity |
|---|---|---|
| H-5 | No genuine standard control; check is not a release gate; only one day | High |
| H-6 | The only committed full-year realism hash is never compared | High |
| M-8 | An inert realism implementation would pass the parity check | Medium |
| M-11 | The projection leaves realism-owned state behind | Medium |

### H-5 - no standard control, no release gate

`#checkRulesetParity` creates one realism run and derives the control from it:

```ts
const realismOpening = await createRun({ seed, ... });
let standardRun = {
  ...realismOpening,
  state: standardParityProjection(realismOpening.state),
};
```

`standardParityProjection` deliberately preserves `runConfig` (its doc at `:388-394` says so),
so the control still declares `rulesetId: 'realism_v1'`, `spatial.zonesEnabled: true`,
`gridEnabled: true` and `cellM: 1`. `src/farmbench/engine/facade.ts#endPhase` (`:297-347`)
assembles the standard system set with the literal `'realism_v1'` (`:305`), so both arms run
the same realism systems; the only difference is the deleted data. The control is therefore
"realism run with realism data projected out", not a standard run.

`RulesetId` is declared as `'realism_v1'` only
(`src/farmbench/engine/state/advanced-systems-state.ts:18`), while the public result schema
still accepts `'standard'` (`src/farmbench/runner/results.ts:238-240`) and
`src/farmbench/engine/authorized-probe.ts#mixedRulesetRejection` is documented as a no-op
defensive guard (`:136-141`). A leaderboard row can be labelled `standard` even though the
engine cannot produce one.

Finally, the caller chain ends at an optional command:

```
bun run validity:gates -- --self-check        (scripts/validity-gates.ts:109-116)
  -> runSelfCheck                             (:335-431)
    -> checkRulesetParity                     (:374)
```

`scripts/release.ts#RELEASE_COMMANDS` (`:118-191`) runs `validity:gates --collect`, which never
calls `checkRulesetParity`. A parity failure cannot block a release.

### H-6 - no committed reference hash

`realism/bench/bench.json` stores `fullYear.finalStateHash`
(`a8713b8e...c1e54c8`) and `realism/baseline/2026-12-01/baseline.perf.json` stores the same
value, but `scripts/bench/check-budgets.ts` reads only `tick.p95` and `gridNightClose.p95`
(`:101-139`). Nothing compares the hash, and the opening hash is not recorded at all. The
"canonical hash unchanged" half of the contract has no executable reference.

### M-8 - inert realism passes

`pass: realismDomainsActive && hashIdentical && navIdentical` does not require
`realismHash !== standardHash`. If zones and grid refs are present but do nothing, the
projection is a no-op and the check reports a pass. It also compares only the final hash, not
a per-tick chain, and never compares opening hashes (only opening NAV).

### M-11 - projection is incomplete

`REALISM_OWNED_FIELD_KEYS` (`:381-386`) removes `zones`, `zoneSoils`, `zoneHistories` and
`gridRef`. `src/farmbench/engine/state/field-state.ts` declares `zoneSpray` (`:169`) and
`zoneApplicationLogs` (`:175`) as REALISM-owned and always materialized, and work orders can
carry `zoneId`/`zones` (`src/farmbench/engine/scheduler/work-orders.ts:447,553`). Those survive
the projection, so the "standard farm truth" still contains realism-only state (and could
contain zone-scoped work orders whose zones were deleted).

## How to fix

1. Decide whether `standard` is still a supported comparability claim.
   - If yes: add a real standard run-config fixture (ruleset plus spatial off), pin the
     opening and final hashes, and make `checkRulesetParity` run in `RELEASE_COMMANDS` or
     `runCollection` so it participates in `publishable`.
   - If no: delete the `standard` literal from result provenance, rename the function to
     `realismOverlayParity`, and remove the standard-hash wording from the validity docs.
2. Extend the window past a zoned plant/zone-commit/harvest cycle, not one day, and compare a
   per-tick hash chain including the opening hash.
3. Require `realismHash !== controlHash` when domains are active, plus a positive control
   where a known realism mutation must change the projected hash.
4. Define one exported realism-owned state-key contract next to `FieldState` and project all
   of it (including zone-scoped work orders/notices); assert that no `zone*`/`grid*` key
   survives.
5. Pin the full-year opening/final hash in the committed baseline and fail on drift (H-6).
