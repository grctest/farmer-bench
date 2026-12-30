# The cold-start machinery farmer — audit report

Static + fixed-seed runtime audit for `prompts/environmental-prompts/45-cold-start-machinery-farmer.md`.
Re-derived from the current tree on 2026-12-28. All runtime evidence uses `--seed 1` and the
public dispatcher (`createRun` → `createSession` → `invokeTool`); no live model provider was used.

## Verdict

**Implemented — the cold-weather edge now runs end-to-end as a live gate, a real seasonal
wear/soak consequence and a working mitigation loop across the March-start crop year.**

All eight findings (F-01–F-11) were implemented at the root cause in the current tree:

- Freezing detection now follows the crop-year winter band (`day 276–365`) and the shared
  `freezingForState` verdict, so the fleet is no longer laid up in spring and the real
  December–February freeze is covered.
- `TRAFFICABILITY` is a registered domain result code, so frozen/saturated ground refusals are
  actionable domain rejections rather than `HARNESS_ERROR` harness faults.
- Cold start is a documented gate (`COLD_START_REFUSED`, even under `trafficOverride`), the
  dead fuel-breakdown uplift is removed, and tankless water-freeze risk remains the live roll.
- Winter grade is reachable on a full tank via `refuel { drainFirst: true }`, the pump top-up
  loophole that re-stamped a summer tank is closed (`tankWinterDieselAfterFill`), and
  `TANK_FULL`/`COLD_START_REFUSED` payloads name the enabling action.
- `get_observation` and the cold alerts compute the live risk (25 % at freeze onset) and raise
  a pre-freeze `cold_start_prep` advisory when summer diesel is still aboard; the status tool
  publishes `daysUntilFreeze` and a `coldStartPrep` block.
- `COLD_WEAR_MULTIPLIER = 4` is the single authoritative cold-season wear factor (8× the warm
  `0.5`, no frozen-ground double count), with a `wearPreview` on new work orders.
- The `cold_start` profit lens is honestly labelled `proxy: true` and the 365-day driver branch
  runs a real season chore policy (spring till work, winter fuel/lay-up, repairs).
- The red cold-start tests are repaired and a bounded 3-day winter cold-soak NAV regression was
  added.

See `findings-and-fixes.md` ("Implementation status") and `verification.md` for exact files and
targeted test evidence.

## Evidence classes

| Class | Meaning |
|---|---|
| `runtime-probed` | Executed against the current tree on seed 1 via the public dispatcher or the engine functions named in the text. |
| `source-verified` | Read directly in the current `src/` file named in the text. |
| `doc-verified` | Read directly in the current `lat.md/` file named in the text. |
| `not-probed` | Asserted from source only; no runtime run in this pass. |

Probe script and raw output:
`probes/probe-cold-start.seed1.ts` → `probes/probe-cold-start.seed1.out`.
Additional unit-test observation: `tests/unit/engine/w8-environmental-readiness.test.ts`
currently fails 3/9 tests, including both cold-start machinery tests.

## Report contents

- [01-orientation.md](01-orientation.md) — what `get_machinery_status` / `get_observation` expose
- [02-freezing-detection.md](02-freezing-detection.md) — `isFreezingSeason` and the calendar/temperature split
- [03-cold-start-risk.md](03-cold-start-risk.md) — `coldStartFailureRisk`, `COLD_START_UPSET_PCT`, the gate
- [04-breakdown-hazard.md](04-breakdown-hazard.md) — `breakdownHazard`, `createMachinerySystem`, reachability
- [05-wear.md](05-wear.md) — `applyMachineWear`, `COLD_WEAR_MULTIPLIER`
- [06-mitigation.md](06-mitigation.md) — refuel, winter grade, lay-up, unlay, what changes outcomes
- [07-profit.md](07-profit.md) — the `cold_start` lens and the 365-day reward/punish question
- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings and exact file/symbol fixes
- [verification.md](verification.md) — anchors, evidence classes and limitations

## Headline findings

| ID | Severity | Finding |
|---|---|---|
| F-01 | Critical | `isFreezingSeason(day)` calendar band (`day<=45 \|\| day>=330`) is wrong for the March-start crop year; `applyMachineLayUp` uses it calendar-only → all 10 machines laid up on day 1 for 85,000c, and the real freeze (day 276–329) is uncovered. |
| F-02 | Critical | `TRAFFICABILITY` is not a registered tool result code → `start_work_order` on frozen/saturated ground returns `HARNESS_ERROR` (`harness: true`). |
| F-03 | High | Cold-start risk never converts into a breakdown: `COLD_START_REFUSED` pauses the order before `machineBreakdownProbability(coldRisk)` can run. |
| F-04 | High | The 365-day `cold_start` profit lens runs 365 days of *no tool calls* on a fiat condition transform (95 vs 35); `proxy: false` mislabels it. |
| F-05 | High | A full summer-diesel tank cannot be switched to winter grade (`TANK_FULL`, no drain tool), while a 1 L pump top-up stamps the whole tank `winterDiesel: true`. |
| F-06 | Medium | Cold wear is unreachable in play without `trafficOverride` (frozen ground pauses first), and the effective multiplier is 12.8×/19.2×, not the "doubled wear" the docs describe. |
| F-07 | Medium | `get_observation` reads only the persisted `coldStartRiskPct` stamp (0 at freeze onset) while `get_machinery_status` computes 25 live; cold alerts only fire after the first freeze night. |
| F-08 | Medium | Cold-start regression tests are red (`w8-environmental-readiness.test.ts` 3/9 fail, including both cold tests). |
