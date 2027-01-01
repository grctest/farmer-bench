# Verification

Re-derived 2026-12-29 from the current `src/` and `lat.md/` tree, with a
fixed-seed (`seed = "1"`) dispatcher probe and direct engine-helper probe. No
live model provider was invoked.

## Source symbol anchors

| Anchor | File present | Symbol present | Exported | Note |
|---|---|---|---|---|
| `src/farmbench/engine/livestock-genetics.ts#projectHerdStructure` | yes | yes | yes | pure; only non-test caller is read-only `replacementPressureView` |
| `src/farmbench/engine/livestock-genetics.ts#selectMatings` | yes | yes | yes | pure; tool-only caller in `matingRecommendations` |
| `src/farmbench/engine/calibrated-livestock.ts#survivorsAfterDays` | yes | yes | yes | only caller is `cohortSurvivorProjection`; not tick-wired |
| `src/farmbench/engine/tick.ts#runTick` | yes | yes | yes | single tick driver; asserts invariants |
| `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick` | yes | yes | yes | live herd path |
| `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | yes | yes | yes | dispatches `assertLivestock` |

Additional anchors checked:

- `src/farmbench/engine/livestock-tick-helpers.ts#settleMortality` (383)
- `src/farmbench/engine/livestock-breeding.ts#advanceHerdGestation` (241)
- `src/farmbench/engine/advanced-reproduction.ts#scheduleSyncProtocol` (159),
  `#advanceReproductionNight` (252), `#transferEmbryo` (381)
- `src/farmbench/engine/labor-system.ts:564`
- `src/farmbench/tools/livestock/registry-livestock-depth.ts#getGeneticsStatus` (927)
- `src/farmbench/tools/registry/advanced-systems.ts` `geneticsTool` (2976)
- `src/farmbench/engine/state/invariants.ts` (1761) positive-quantity list

## Source files cited

All present: `calibrated-livestock.ts`, `livestock-genetics.ts`,
`livestock-tick.ts`, `livestock-tick-helpers.ts`, `livestock.ts`,
`livestock-breeding.ts`, `advanced-reproduction.ts`, `labor-system.ts`,
`state/invariants.ts`, `state/invariants-livestock.ts`, `housing.ts`,
`observe-views.ts`, `tick.ts`, `scoring.ts`, `livestock-notes` tool files.

## lat.md references

| Reference | Resolved |
|---|---|
| `lat.md/livestock-systems.md#Genetics and breeding` | yes |
| `lat.md/livestock.md#Herds` | yes |
| `lat.md/livestock-systems.md#Advanced reproduction` | yes |
| `lat.md/design-decisions.md#Evidence over claims` | yes |
| `lat.md/scoring.md#NAV and outcomes` | yes |

## Runtime probe

- Harness: `bun /tmp/genprobe/probe.ts`, `bun /tmp/genprobe/probe2.ts`,
  `bun /tmp/genprobe/probe3.ts` against `createRun({ seed: '1' })` and
  `createSession()` from `src/farmbench/runner/dispatcher.ts`.
- No external network or model provider was involved.
- Captured facts (all `runtime-probed`):
  - `get_genetics` with `cullRate`/`mortalityRate`/`growthRate`: `VALIDATION_ERROR`,
    state hash unchanged (schema does not expose those properties).
  - `get_genetics` with `sires`/`dams` candidate arrays: `VALIDATION_ERROR`
    (`/sires` and `/dams` must be number).
  - `manage_livestock action=mating_plan` with extreme candidates: `OK`, one
    advisory recommendation, state hash unchanged.
  - `projectHerdStructure` / `selectMatings` called directly with extreme
    inputs: finite bounded outputs, inputs unmutated.
  - `survivorsAfterDays('layer', 60, 1) = 59.988`; actual tick took head
    `60 → 57` with a `POST-000007` mortality write-off (losses debit 2,400 /
    livestock credit 2,400).
  - `assertStateInvariants`: passes after tick; rejects float projection
    `59.988`; accepts `1_000_000_000`.
  - `get_nav_breakdown`: total 22,018,136; reconciliation balanced with
    difference 0; livestock bucket 45,600 equals `H-001.valueCents`; receivables 0.

## Summary

- Anchors checked: 6 prompt anchors + 9 additional anchors; 0 missing.
- Zero-live-caller findings: `projectHerdStructure` (tick),
  `selectMatings` (tick), `survivorsAfterDays` (tick),
  `cohortSurvivorProjection` (all of `src/`).
- lat.md references unresolved: 0.
- Evidence classes used: `source-verified` and `runtime-probed` only.

## Implementation verification (2026-12-31)

Targeted checks run after implementing F1–F4, from `/workspace/farmer-bench`:

| Command | Result |
|---|---|
| `bun test tests/unit/engine/genetics-projection-farmer.test.ts` | `10 pass / 0 fail` |
| `bun test tests/unit/agent-readiness-v6-breeding-genetics.test.ts` | `16 pass / 0 fail` |
| `bun test tests/unit/runner/livestock-flows-e.test.ts -t genetics` | `2 pass / 0 fail` |
| `bun /tmp/genprobe2/probe.ts` | seed-1 probe, all expectations met (below) |
| `./node_modules/.bin/biome check src/farmbench/tools/registry/advanced-systems.ts tests/unit/runner/livestock-flows-e.test.ts` | `0 errors`, 2 pre-existing warnings in unrelated lines |

Seed-1 probe (`/tmp/genprobe2/probe.ts`, `createRun({ seed: '1' })`,
`createSession`, `invokeTool`, no model provider) output:

- `get_genetics` on the opening layer herd → `VALIDATION_ERROR` (species not
  breedable; `buy_livestock` hint); state hash unchanged.
- `manage_livestock action=mating_plan` on the opening layer herd →
  `VALIDATION_ERROR`; state hash unchanged.
- `survivorsAfterDays` through the `livestock.ts` barrel:
  `layer 60/1 = 59.988`, `layer 60/365 = 55.775642583573976`.
- `assertStateInvariants`: injected `head = 59.988` rejected (`negative or
  unsafe quantity`); injected `head = 1_000_000_000` rejected (`herd H-001 head
  exceeds the layer state-integrity ceiling of 30000`).
- `advance_one_day`: `H-001` head `60 → 57`; invariants pass after the tick.
- On a bought dairy herd: `get_genetics` with `cullRate`/`mortalityRate`/
  `growthRate` and candidate arrays → `OK` (`replacementRate: 0.25`, 5
  recommendations); `cullRate: 5` → `VALIDATION_ERROR`; `sires: 5` →
  `VALIDATION_ERROR`; `manage_livestock action=mating_plan` → `OK` with 5
  recommendations; both leaving the state hash unchanged.

Intentional contract change: `get_genetics` on a non-breedable herd (including
the opening layer herd) now returns `VALIDATION_ERROR` with a `buy_livestock`
hint instead of `OK`. Stale runner fixtures in
`tests/unit/runner/livestock-flows-e.test.ts` were updated to use a dairy herd
and valid genetics records.

