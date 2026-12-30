# 01 — Ruleset parity

## Contract

- `lat.md/validity.md#Performance profile evidence` says the parity verdict is a release-gate input and that `comparePerformanceProfile` fails on any shard-count mismatch.
- `lat.md/engine-support.md#Zones and spatial readers` says `zoneCropValues` returns null for a field with no live zone stands so standard NAV is identical with or without realism code.
- `lat.md/state-model.md#Core and extensions` says realism keys are optional extensions and absent keys are canonically omitted, which is why a standard hash stays stable.
- `lat.md/architecture.md#Rulesets and comparability` says the current run config always resolves to `realism_v1`; `standard` is therefore a projection/fidelity comparison rather than a selectable ruleset.

## Code path and live callers

- `src/farmbench/validity/performance.ts#standardParityProjection` removes only `zones`, `zoneSoils`, `zoneHistories` and `gridRef` from each field, plus `gridQuality` from the state (`REALISM_OWNED_FIELD_KEYS`, `performance.ts:351-379`).
- `src/farmbench/validity/performance.ts#checkRulesetParity` creates one realism run, projects a second run from it, advances both by `ticks` (default `RULESET_PARITY_DEFAULT_TICKS = 4`, `performance.ts:395`), and compares recorded `realismFinalNavCents` vs `standardFinalNavCents` plus the projected canonical hash vs the control hash (`performance.ts:404-452`).
- `gridTickEnabled` (`src/farmbench/engine/spatial/grid-tick.ts:612`) is the realism-active predicate; if it is false the check fails closed instead of passing vacuously.
- Live caller chain: `scripts/validity-gates.ts#runSelfCheck` (`scripts/validity-gates.ts:341`, call at `389`) and `tests/unit/validity/ruleset-parity.test.ts`. `runCollection` (`scripts/validity-gates.ts:604`) does **not** call `checkRulesetParity`, and `scripts/release.ts#RELEASE_COMMANDS` runs `validity:gates --collect` (`release.ts:116-196`), not `--self-check`.

## Seed-1 runtime probe

Command: `bun /tmp/probe-rppg.ts` (fixture: `createRun({seed:'1'})`, bounded 1-day window).

- `gridTickEnabled`: `true`; field 0 has 2 zones and a 200 x 809 1 m `gridRef`; opening NAV `22,137,700`.
- One tick: `hashIdentical: true`, `navIdentical: true`, `realismFinalNavCents = standardFinalNavCents = 22,139,504`.
- Four ticks (one full day): `hashIdentical: true`, `navIdentical: true`, `realismFinalNavCents = standardFinalNavCents = 22,138,234`.
- Projected vs control hash at 4 ticks: `f196c482...` for both; the unprojected realism hash is `6380c6e9...`, proving the control run really did differ in realism-owned state.
- A seed-1 dispatcher probe (`createRun({seed:'1'})` then `get_observation` / `get_validity_status`) returned `OK` and `get_validity_status` exposes no performance or parity fields (`mentionsPerformance: false`, `mentionsParity: false`).

## What works

- The parity check is fail-closed, requires realism domains to be active, and genuinely exercises two states over deterministic ticks.
- The projection preserves non-realism state such as `runConfig` labels and only removes realism-owned truth, so a hash match is meaningful for those seams.
- The seed-1 hash/NAV identity holds over the tested 1-tick and 4-tick windows.

## What is broken or missing

1. **Enforcement gap (High).** `checkRulesetParity` is not part of the release/publish path. `scripts/validity-gates.ts#runCollection` computes `publishable` from `report.publishable`, `verifiersSatisfied`, `performanceParity.pass` and `performance.pass` only (`validity-gates.ts:708-713`); `scripts/release.ts#RELEASE_COMMANDS` uses `--collect`, so a release can publish with failing ruleset parity. `--profile` likewise emits no ruleset-parity field.
2. **Bounded proof (Medium).** The default window is one day (4 ticks). A realism leak that only appears later in the year cannot be caught by the default call; the only committed seed-1 proof in this pass is 1 and 4 ticks.
3. **Projection incompleteness risk (Medium).** `REALISM_OWNED_FIELD_KEYS` is a hand-maintained four-key list plus `gridQuality`. Any new realism-owned state seam added to `FarmState` without updating that list would be carried into the control run and produce a false pass (or a false failure if the run config is later folded into hashing).
4. **Opening state hash not compared (Low).** `checkRulesetParity` compares opening NAV via `snapshot`, not the opening canonical `stateHash`.

## Fixes

- In `scripts/validity-gates.ts#runCollection`, call `checkRulesetParity({seed: '1'})` and include `rulesetParity.pass` in `publishable`; surface the result in the collection artifact and the `--profile` payload.
- Add an explicit test that projects every realism-owned key in `FarmState` (and fails if a new field appears that is not classified) rather than relying on a static delete list.
- Compare opening `stateHash(realismOpening.state)` with `stateHash(standardRun.state)` and add a bounded multi-day parity probe (for example, one seed at 8 or 16 ticks) to the harness.
- Expose a read-only `performance` / `parity` summary on `get_validity_status` or a dedicated read tool so an agent can see the gate surface (see finding F-09).

## Status

- Evidence: `docs-verified`, `source-verified`, `runtime-probed` (seed 1, 1 and 4 ticks).
- Outcome: **partial pass** — parity logic passes on seed 1, but the gate is not enforced on the release/publication path.
