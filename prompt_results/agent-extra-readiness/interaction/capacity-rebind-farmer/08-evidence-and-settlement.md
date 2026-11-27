# Stage 8 — Evidence and settlement

## Question

Does a fixed-seed 365-day year produce observable evidence that purchases rebind slots and raise throughput, or is capacity cosmetic?

## Observed 365-day evidence (all `--seed 1`)

| Observable | Baseline | Machine + 2 hires | Source |
|---|---|---|---|
| Days advanced | 365 | 129 then `BANKRUPT` | `probe-year` `stop`, `daysAdvanced` |
| Clock | `yearIndex 1, day 1, morning, ticks 1460` | `yearIndex 0, day 130, morning, ticks 516` | same |
| Opening capacity | `crew 1, machines 10, trucks 1, schedulableCrew 1` | `crew 3, machines 11, trucks 1, schedulableCrew 2` | same |
| Mid-year capacity (day 182) | `crew 1, machines 10, trucks 1` | n/a (bankrupt before day 182) | `capacityMid` |
| Year-end serviceable machines | 9 (down from 10) | 11 | `capacityEnd` |
| Terminal cash | 9,245,640 cents | −2,260,070 cents | `cashCents` |
| Terminal hash | `5be0f980e8e0ecbefa2941d9593bd600d82b64c43999657100ffaf1e6ca979fa` | `10d16ce59dff60bdeddd4b10b80f0e852b46ca082514e81c6349489c4069fbc2` | `hash` |
| Work orders completed | 0 | 0 | no orders created in the year probe |

## What works

- The four-phase clock and horizon are real: 365 `advance_one_day` calls produced exactly 1460 ticks and a year rollover, matching `src/farmbench/core/calendar.ts#DAYS_PER_CROP_YEAR` × four phases and `lat.md/simulation#Phase clock`.
- Rebinding is observable over the year without any purchase: the baseline arm's machine slot fell 10→9 as fleet condition decayed, which can only happen if `capacityResourcesForState` is recomputed each phase (`index.ts:264`) rather than cached at session start.
- Purchases settle real state and cash (stage 4) and immediately change tool-visible slots (stage 5); the purchased arm starts at `crew 3, machines 11` versus baseline `crew 1, machines 10`.
- Short-window throughput evidence is real: 1 active/progressing order at crew 1 versus 3 at crew 3 (stage 7).

## What is broken or missing for an AI agent

- **No full-season contrast arm exists.** The purchased arm bankrupts on day 129 (tick 516) with cash −2,260,070, so there is no 365-day observation of the expanded slots. This is an economic/payroll calibration issue, not a wiring defect — `lat.md/validity-evidence#Baselines` already records that no published fixed-seed year clears a profitability floor — but it prevents the persona from completing the same season it is comparing.
- **The year probe creates no work orders**, so neither arm produced settlement evidence (`completedOrders: 0`). The throughput evidence therefore comes from the short-window probe (stage 7), not from the year; a single instrument that runs a scripted year with purchases is missing.
- **The fixed-seed scripted reference driver does not run in this tree.** `bun run farmbench run --seed 1 --driver scripted_farm_year` exits 1 with `Canonical JSON does not allow values of type undefined`, contradicting `lat.md/runner-scripts#Scripted farm driver:11` and the reproducibility claim in `lat.md/validity-evidence#Baselines`. This blocks using the published driver as the year-long evidence source for the capacity lens.
- **Capacity is not an evidence artifact.** No tool or CLI emits a before/after slot record, so the observed rebinding lives only in probe output; `lat.md/validity-evidence#Baselines` publishes NAV/lot counts, not dispatch slots or idle capacity.

## Fix

1. Add a fixed-seed capacity reference run: a provider-free driver that buys a machine and hires two workers, creates a steady stream of work orders, and publishes opening/mid/end `get_action_capacity` slots, active/queued counts and completed-order counts alongside NAV — regenerate with a `reference:capacity` script and bind it to a validity check.
2. Diagnose the scripted driver's `undefined` value before relying on `docs/reference/scripted-year-baseline.json`; the failure is likely an undefined field in a canonicalized order/effect record (adjacent to this lens but blocks the evidence chain).
3. Address the payroll/income calibration so a crew-expanded arm can reach day 365, or scope the capacity reference to a bounded horizon where the purchased arm remains solvent; either way, publish the chosen horizon explicitly.

## Evidence citations

`src/farmbench/engine/scheduler/index.ts#runScheduler:264`; `src/farmbench/core/calendar.ts#DAYS_PER_CROP_YEAR`; `src/farmbench/runner/scripted.ts#runScriptedFarmYear`; `lat.md/runner-scripts#Scripted farm driver:7-11`; `lat.md/validity-evidence#Baselines:7-11`; `lat.md/simulation#Phase clock`; `--seed 1` probe fields `year.baseline`, `year.purchased`, and the `bun run farmbench run --seed 1 --driver scripted_farm_year` CLI result.
