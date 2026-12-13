# Consequence audit — grain storage and drying

Fresh source-first audit of `grain_bin_hopper`, the `grain_bin` and `silo`
infrastructure assets, and the engine drying procedure (no dryer catalog id).

## Run identity

| Item | Value |
|---|---|
| Seed | `1` (seeds `2`/`3` declared, **not executed** — source-only) |
| Ruleset | `standard` audit label; source forces `realism_v1` |
| Opening scenario | [[src/farmbench/engine/scenario.ts#buildStartingState]]: hopper bin 1,000 bu (condition 70, 800,000c), `grain_bin` due day 160, `silo` due day 210 |
| Observability / detail | `full` / `herd` |
| Perturbation / difficulty / stance | `baseline` / `standard` / `pragmatist` |
| Horizon | 365 days; 730 for carryover/year-boundary |
| Runtime | **not re-probed**: no dispatcher probe authorized; no tests/lint/typecheck/`lat check`/providers |

## Evidence classes

**source-verified**, **committed-artifact**, **runtime-probed** (none),
**historical** (prior reports only).

## Overall verdict

**Partially functional.**

- **Technical support:** wet-holding clocks, bin-prep-gated Night shrink,
  heating loss, grade aging, co-storage risk, pest growth/baiting, failed-bin
  spoilage, explosion/combustion Night passes, bin-entry safety, drying capacity,
  fuel/fee once-keys, moisture shrink, destination gates and NAV coupling are
  wired. The dust-sweep/explosion cleanup and dryer service/derate paths have no
  caller.
- **Economic result:** drying and storage losses are priced and posted; the
  unreachable cleanup means a dust-saturated bin stays hazardous permanently,
  and the unreachable dryer service means a broken persisted dryer cannot be
  recovered.

## Caveats

- There is no dryer machine id; `state.dryer` is optional and absent at open, so
  drying runs on the published provisional procedure (500 bu/h).
- Prior run replaced; prior findings re-adjudicated in `findings-and-fixes.md`.
