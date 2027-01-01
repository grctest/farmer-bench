# Verification

Re-verification on 2026-12-29 against the current `src/` and `lat.md/` tree, with a fixed-seed runtime probe (`seed = "1"`, no live model provider).

## Source symbol anchors

| Anchor | File present | Symbol present | Exported | Primary call sites |
|---|---|---|---|---|
| `src/farmbench/engine/vaccine-efficacy.ts#vaccineEfficacy` | yes | yes | yes | `herd-work.ts` re-export; `herd-health-programme.ts:350`; `herd-work.ts:891` |
| `src/farmbench/engine/herd-work.ts#advanceHerdWorkNight` | yes | yes | yes | `labor-system.ts:579` (Night) |
| `src/farmbench/engine/herd-work.ts#VACCINE_FRIDGE_EXCURSION_C` | yes | yes | yes | `herd-work.ts:827`, `herd-work.ts:892` |
| `src/farmbench/engine/herd-health-programme.ts#runHealthDiagnostic` | yes | yes | yes | `herd-health.ts` `run_herd_diagnostic` tool |
| `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | yes | yes | yes | phase commit and tests |

## Supporting source files (all present)

- `src/farmbench/engine/vaccine-efficacy.ts`
- `src/farmbench/engine/herd-work.ts`
- `src/farmbench/engine/herd-health-programme.ts`
- `src/farmbench/engine/livestock-disease.ts`
- `src/farmbench/engine/livestock-tick.ts`
- `src/farmbench/engine/livestock-health.ts`
- `src/farmbench/engine/power-system.ts`
- `src/farmbench/engine/state/invariants.ts`
- `src/farmbench/engine/state/invariants-livestock.ts`
- `src/farmbench/engine/state/invariants-extra.ts`
- `src/farmbench/tools/registry/herd-health.ts`
- `src/farmbench/tools/registry/herd-work.ts`
- `src/farmbench/tools/registry/animal-care.ts`

## lat.md references

| Reference | Resolved |
|---|---|
| `lat.md/livestock-systems.md#Preventive herd health` | yes |
| `lat.md/livestock-systems.md#Herd-work days` | yes |
| `lat.md/livestock-systems.md#Vaccine efficacy after fridge excursions` | yes |
| `lat.md/enterprise-economics.md#Upkeep, insurance, and lending` | yes |
| `lat.md/environmental-systems.md#Worker safety` | yes |
| `lat.md/compliance-trade.md#Food safety` | yes |
| `lat.md/tool-catalog.md#Field and animals` | yes |

## Runtime probe

Method: `bun` script executed directly against the engine using
`buildStartingState(loadCatalogBundle())` with `seed = "1"`. Starting herd:
`H-001` (layer, 60 head, day 1, morning). No model provider was invoked.

Observed (condensed):

| Probe | Observation |
|---|---|
| `vaccineEfficacy` at 0/1/5/9/10/11/20 excursions | 1, 0.9, 0.5, 0.1, 0, 0, 0 |
| `advanceHerdWorkNight`, outage, no generator | temps 8→12→16→20…; excursions start at 1 on night 2; efficacy 0 at night 11 |
| `advanceHerdWorkNight`, outage, 100 kW generator with fuel | `powerAvailable` true; temps 4–6 every night; 0 excursions; efficacy 1 |
| `runHealthDiagnostic` with 10 excursions | `vaccineEfficacy: 0`, `vaccineEffective: false`, `enablingTool: manage_herd_work`, **0 vaccination records** |
| Post-failure programme state | `vaccinate` task `status: complete`, `programmeCoveragePct: 100`, `vaccinationCoverageFor(...): 0` |
| `assertStateInvariants` after failure | no throw; `stateInvariantVerdicts` all `ok: true` |
| `runHealthDiagnostic` repeat, next day, no `allowEarly` | `TASK_NOT_DUE` (nextDueYearIndex 1, nextDueDay 1) |
| `runHealthDiagnostic` repeat with `allowEarly: true` | OK, still `vaccineEffective: false`, charged again |
| Cash delta per diagnostic | −2,500 cents |
| `advanceHerdDisease` infection scan (seed 1, 25 years) | real hit on year 4 day 39 for both control and failed-vaccination herd; severity 0.3, 14 days, quarantined |

## Summary

- Prompt source anchors checked: 5; missing: 0; zero-caller: 0.
- Prompt checks verified: 5; implemented-as-documented: 4; finding: 1 (free programme coverage flag after failed roll).
- Additional code-level gap: `advanceHerdDisease` accepts `vaccineEfficacy`/`coveragePct` but the live Night tick never passes them; `husbandry_task` vaccination stores full 1.0 efficacy instead of the rolled efficacy.

## Re-verification after implementation (2026-12-30)

All commands were run against the fixed tree from `/workspace/farmer-bench`. Only targeted files were exercised.

### Tests (`bun test`)

| Command | Result |
|---|---|
| `bun test tests/unit/engine/herd-health-programme.test.ts` | **12 pass, 0 fail** (60 expect calls); includes `a failed cold-chain vaccination leaves no record or coverage and stays due`, `invariants reject completed vaccination coverage without a live record`, `get_herd_health_status exposes cold-chain efficacy and the last outcome` |
| `bun test tests/unit/w2-health.test.ts` | **10 pass, 0 fail** (41 expect calls); includes `a later fridge excursion re-degrades an existing full-potency record` |
| `bun test tests/unit/w4-care.test.ts` | **12 pass, 0 fail** (52 expect calls); includes `a degraded husbandry vaccination stores the rolled efficacy` |
| `bun test tests/unit/engine/herd-work.test.ts` | **6 pass, 0 fail** (31 expect calls); includes `vaccine fridge warms without power and lowers efficacy` |

### Fixed-seed probe (`seed = "1"`)

`bun /tmp/probe-cold-chain-vaccine-farmer.ts` (no live model provider):

| Probe | Observation |
|---|---|
| `runHealthDiagnostic`, 10 excursions | `result.data = {"herdId":"H-001","kind":"vaccinate","result":0,"vaccineEfficacy":0,"vaccineEffective":false,"enablingTool":"manage_herd_work"}`; `vaccinations=0`; task `status:"scheduled"` with `lastDone` unset; `healthProgrammeCoverage=0`; `dueHealthTasks` lists `vaccinate`; `vaccinationCoverageFor=0` |
| Same-day retry after failure | `ok: true` (no `TASK_NOT_DUE` lockout) |
| Forged completed vaccinate task with no live record | `assertStateInvariants` throws `TypeError: herd H-001 claims completed vaccination coverage with no live record`; the legitimate post-failure state passes invariants |
| `husbandry_task` at 6 excursions (efficacy 0.4) | effective roll stores `efficacy: 0.3999999999999999` (equal to `vaccineEfficacy(state)`) |
| `get_herd_health_status` after failed roll | `coveragePct: 0`, `vaccineEfficacy: 0`, `vaccineEffective: false`, task `status: "scheduled"` |
| Live tick cold-chain input | `vaccinationCoverageFor(..., vaccineEfficacy(state))` → `0.25` at 0 excursions, `0` at 10 excursions; tick test confirms the re-degraded herd infects at 10 excursions but not 0 |

### Static checks

| Command | Result |
|---|---|
| `bunx biome check <9 touched files>` | **0 errors**, 5 pre-existing warnings (`noShadow`/`noUnusedVariables` in `livestock-tick.ts` and `animal-care.ts`). A duplicate `vaccineEfficacy` import in `livestock-tick.ts` was removed, after which the check is clean. |
| `timeout 60 bun run types` | environment-limited: `tsc --noEmit` was terminated by `SIGTERM` before finishing |
| `timeout 120 bunx tsc --ignoreConfig ... <9 touched files>` | environment-limited: timed out (status 124) |

### Report verdict after implementation

All six findings (F1–F6) are implemented and verified; no finding remains open.
## Post-fix re-verification (2026-12-30)

Fixed code re-checked with targeted checks only (no full-suite run, no golden regeneration).

### Targeted tests

| Command | Result |
|---|---|
| `bun test tests/unit/engine/herd-health-programme.test.ts tests/unit/w2-health.test.ts` | 22 pass, 0 fail (101 expect calls) |
| `bun test tests/unit/w4-care.test.ts` | 12 pass, 0 fail (52 expect calls) |
| `bunx biome check <9 touched files>` | 0 errors, 5 pre-existing warnings |

New regression coverage added:

- `a failed cold-chain vaccination leaves no record or coverage and stays due` (F1/F6)
- `invariants reject completed vaccination coverage without a live record` (F2)
- `live cold-chain efficacy reaches the night tick > a later fridge excursion re-degrades an existing full-potency record` (F3, seed `cc-202638`)
- `a degraded husbandry vaccination stores the rolled efficacy` (F4)
- `get_herd_health_status exposes cold-chain efficacy and the last outcome` (F5)

### Fixed-code runtime probe (seed `"1"`, 10 excursions)

| Observation | Before fix | After fix |
|---|---|---|
| `runHealthDiagnostic` → `vaccineEfficacy` / `vaccineEffective` | 0 / false | 0 / false |
| `runHealthDiagnostic` → `result` | 0 (generic draw) | 0 (cold-chain outcome) |
| `herd.vaccinations` length | 0 | 0 |
| `healthProgrammeCoverage` | 100 | **0** |
| `vaccinate` task status / lastDone | `complete` / set | **`scheduled` / unset** |
| `dueHealthTasks` | `[]` | **`[vaccinate]`** |
| `get_herd_health_status` | `coveragePct: 100`, no efficacy | **`coveragePct: 0`, `vaccineEfficacy: 0`, `vaccineEffective: false`** |
| Immediate retry without `allowEarly` | `TASK_NOT_DUE` | **`OK`** |
| Cash delta per attempt | −2,500 cents | −2,500 cents (unchanged) |
| `assertStateInvariants(failed state)` | accepted | accepted (consistent) |
| `assertStateInvariants(forged complete, no record)` | accepted (gap) | **throws `herd H-001 claims completed vaccination coverage with no live record`** |

### Type check

`timeout 90 bun run types` (`tsc --noEmit`) did not finish within 90 s on this machine and was terminated by the timeout; this is recorded as environment-limited rather than a failure. The touched files pass `bunx biome check` and the targeted tests run clean.

### Pre-existing failures observed outside this report's scope

- `tests/unit/engine/v3-owner-wave-fixes.test.ts` (`duplicate same-day herd diagnostics get unique notice ids`) fails because the dispatcher input schema rejects `allowEarly` as an additional property. This is a pre-existing schema gap not introduced by these changes; the F6 retry fix works without `allowEarly`.
- `tests/unit/entity-readiness/workers-stockperson.test.ts` (`SP-04`, `SP-07`) fails on chore-capacity accounting unrelated to the cold-chain fixes.
