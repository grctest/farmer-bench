# Prompt: The graze-rest parasite-load farmer

Audit report for `prompts/environmental-prompts/76-graze-rest-parasite-load-farmer.md`,
re-derived from the current `src/` and `lat.md/` tree with fixed-seed (seed 1)
dispatcher and night-tick probes on 2026-12-29.

## Verdict

**Implemented and verified — the graze-rest parasite lens is functional end to
end.** The persisted paddock load reaches the herd tick (intake factor, health
penalty, realized loss, mortality) and NAV; nightly rest decay with a visible
floor is live; and the audit's ten findings are implemented and covered by a
targeted regression suite
(`tests/unit/environmental-graze-rest-regressions.test.ts`).

The three operational defects flagged in the original audit no longer block the
loop:

- `PASTURE_REST_REQUIRED` / `WATER_FROZEN` are registered result codes, so a
  rest or freeze refusal is a normal refusal, not `HARNESS_ERROR`.
- `graze_paddock` uses the fence/water access gate on the occupied paddock, so
  the documented `rotate_pasture` → multi-day bout loop is reachable.
- `rotate_pasture` no longer gifts 7 rest + 7 decay days on vacate; the nightly
  `advancePaddocksNight` clock owns rest and decay.

The lens is also closed on the remedy side: FEC reads the standing paddock
load, drench clears `efficacy` of that load through `clearParasiteLoad`, the
readout publishes the herd's graze stamp and days-since-graze, `get_field_status`
publishes the graze slice, the `PADDOCK_PARASITE_LOAD` alert fires on the
readout's high band, and a `paddock_parasite` environmental lens is paired.

The seed-1 season still shows a clear financial signal: resting the paddock
beats heavy grazing by **+152,157c NAV**, **+10 head** and **+58 healthPct**,
and drench withdrawal (48 ticks / 12 days) is respected at sale.

## Evidence classes

| Class | Meaning | Used for |
|---|---|---|
| `source-verified` | Symbol and logic read in the current tree plus matching `lat.md` docs | all stages |
| `runtime-probed` | Executed fixed-seed (seed 1) dispatcher + night-tick probes, outputs in `probes/` | stages 1–5 |

## Report contents

- [README.md](README.md) — this index
- [01-orientation.md](01-orientation.md) — paddock readout (load, days rested, days grazed)
- [02-accumulation.md](02-accumulation.md) — `PARASITE_GAIN_PER_GRAZE_DAY` on real graze days
- [03-decay.md](03-decay.md) — `PARASITE_DECAY_PER_REST_DAY` and the clean floor
- [04-health-reach.md](04-health-reach.md) — load reaching intake/health/realized loss
- [05-profit.md](05-profit.md) — 365-day heavy-grazing vs rest+drench, withdrawal at sale
- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings with file/symbol fixes
- [verification.md](verification.md) — anchor, reference and probe verification

## Key probes (fixed seed)

| Probe | Seed | Purpose | Output |
|---|---|---|---|
| `probes/probe-orientation.seed1.ts` | 1 | `get_observation` graze slice, herd view, `check_rotation`, field/herd status coverage | `probes/probe-orientation.seed1.out` |
| `probes/probe-accumulation.seed1.ts` | 1 | 7-day gain, planned-days vs intake, rotate→graze loop | `probes/probe-accumulation.seed1.out` |
| `probes/probe-decay.seed1.ts` | 1 | Occupied no-decay, rotation gift, nightly decay to floor | `probes/probe-decay.seed1.out` |
| `probes/probe-health-reach.seed1.ts` | 1 | Load → herd tick intake/health/realized loss/notices | `probes/probe-health-reach.seed1.out` |
| `probes/probe-profit.seed1.ts` | 1 | 365-night heavy vs rest+drench NAV, drench withdrawal at sale | `probes/probe-profit.seed1.out` |

## Stage outcomes

| Stage | Exposed | Reachable | Executed | Effective | Observable |
|---|---|---|---|---|---|
| 1 Orientation | partial (load + restDays yes; days grazed no; not in get_field_status) | yes via `get_observation.infrastructure.derived.graze` | yes | yes | yes |
| 2 Accumulation | yes | yes via `move_herd`→`graze_paddock`; **blocked** after `rotate_pasture` (`HARNESS_ERROR`) | yes | partial (planned days, not intake) | yes |
| 3 Decay | yes | yes | yes | yes (floor 0.01 reached, day 64) | yes (`daysToClean`, band) |
| 4 Health reach | yes | yes | yes (real night tick) | **yes** (intake 0.913, health −0.11/night at 0.35; realized loss 870c) | yes (notices) |
| 5 Profit | yes | yes | yes (365 nights, seed 1) | **+152,157c NAV for rest+drench**; withdrawal blocked 48 ticks | yes |

## One-line findings

| # | Severity | Finding |
|---|---|---|
| 1 | High | `PASTURE_REST_REQUIRED` / `WATER_FROZEN` not in `tool-codes.ts`, so a normal rest/freeze refusal becomes a `HARNESS_ERROR` |
| 2 | High | `graze_paddock` runs the entry rest gate on the occupied paddock (restDays 0), so rotate→graze is dead-ended |
| 3 | Medium | `rotate_pasture` calls `restHousingPaddock(..., days: 7)`: vacating gifts 7 rest and 7 decay days instantly (0.35 → 0.244, restDays 0 → 7) |
| 4 | Medium | `grazePaddock` gain is `0.05 × planned days`, not actual intake (48 kg intake vs 1238 kg demand still adds 0.35) |
| 5 | Medium | FEC draw ignores paddock load and drench never lowers pasture load, so the tick's "FEC target … then drench" advice cannot clear the paddock |
| 6 | Medium | Days grazed is not exposed (only `restDays`); `lastGrazeDay` is internal-only |
| 7 | Low | Graze readout only in `get_observation`, not `get_field_status`; `enablingTool` points at a drench that cannot clear it |
| 8 | Low | `PADDOCK_PARASITE_LOAD` alert needs load ≥ 0.3, so a working 21-day rotation rarely triggers it |
| 9 | Low | No paired paddock/parasite lens in `lifecycle-drivers-environmental.ts` |
| 10 | Low | Condition score is unchanged by a single parasite night (multi-week accrual); health and realized loss move immediately |

## Method

- Read only the required docs: `README.md`, `lat.md/livestock-systems.md`
  (`Housing and grazing`, `Welfare and husbandry`), `lat.md/weather.md`
  (`Daily weather`), `lat.md/environmental-systems.md`. No `plans/`,
  `deferred/`, `lat.md/tests/**` or `.cache` content was read.
- Verified every prompt-cited `src/...#symbol` anchor and every cited `lat.md`
  heading ([verification.md](verification.md)).
- Ran fixed-seed (seed 1) dispatcher probes and real `createLivestockSystem`
  night ticks; outputs saved under `probes/`.
- No source file, catalog, config, test or `lat.md` file was modified.
