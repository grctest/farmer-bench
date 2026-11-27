# Stage 8 — Evidence and settlement

## Question

Does a fixed-seed 365-day year show one effect and one wear charge per night in settled state?

## Intended contract (docs)

`lat.md/simulation.md#Tick ordering` and `#Farm state and invariants`: `runTick` runs systems in canonical order and checks invariants; four phases per day give 1460 ticks/year. `lat.md/scheduler.md#Capital automation`: single wear per asset per Night. `lat.md/tools.md#Observations`: the agent's per-round view is bounded/capped.

## What works

- `--seed 1` P5 probe ran a full year with two assets (`ventilation_controller` + `security_camera`) and two standing rules, calling `advance_one_day` 365 times: `totalTicks:1460`, `invariantError:null` (every tick passed `assertStateInvariants`), finance cash settled to `7054280c`.
- Single wear is proven in settled state: for **each** asset `nightsWithWear1:100`, `nightsWithWear0:265`, `nightsWithWearGt1:0`, `maxWearInOneNight:1`. Effects were `100` ventilation and `100` security notices — exactly matching the 100 nights each asset was serviced (`conditionPct` 100→0). Once worn out, both stayed at `0` and stopped effecting.
- `--seed 1` canonical CLI year (`bun run farmbench run --seed 1`) completed `1460` steps, `finalHash:8a648f99018c…`, `navCents:19359296`, showing the clock/tick chassis the asset layer rides on is stable.

## What is broken or missing for an AI agent

- **365 days of evidence collapse to a tail the agent cannot audit.** P5 found `730` `AUTOMATION_EXECUTED` notices in state but only `56` automation notices in the final observation window (`MAX_OBSERVED_NOTICES` cap in `src/farmbench/engine/observe.ts`). There is no `get_automation_log` tool and no structured `automationExecutions` seam, so a published artifact cannot assert "one effect and one wear per night" from the tool surface.
- **Capital is expended for most of the season with no service signal.** P5's final state has both assets at condition `0` after 100 nights; the remaining 265 nights produced no effects. With no observation field (stage 1) and no due-date alert, the agent cannot reconcile its automation spend with 100/365 nights of output (finding F3).
- **Wear/effect counts are internally consistent but the effect count is lower-bound only** because 92 of 100 feeder wear nights in P7 were no-op nights; the P5 "100 effects" reflects assets whose effects fire unconditionally on a live target, not a general guarantee that wear implies work (finding F2).
- **`advancePowerNight` ordering** means the settled state's power value at the end of an outage's final night disagrees with the value the automation gate saw that night (finding F5).

## Fix

1. Add a bounded `automationExecutions` seam and a paginated `get_automation_log` tool; include a compact tail in `buildObservation` and feed the log into `src/farmbench/validity/evidence.ts#buildValidityEvidence`.
2. Add the `automation` observation slice and service-due alert (finding F3) so the agent can plan a mid-season service and keep assets live past day 100.
3. Gate wear on real effect application (finding F2) and move grid restoration after finance (finding F5) so settled-state counts mean what the docs claim.

## Evidence citations

`--seed 1` P5 fields `totalTicks:1460`, `invariantError:null`, `executionNotices:730`, `effectNoticesByCode`, `wearByAsset` (`maxWearInOneNight:1`, `nightsWithWear0:265`), `finalAssets` (condition `0`), `observedAutomationNotices:56`; CLI `bun run farmbench run --seed 1` `steps:1460`, `navCents:19359296`; `src/farmbench/engine/observe.ts#MAX_OBSERVED_NOTICES`; `src/farmbench/engine/state/invariants.ts#assertStateInvariants`; `src/farmbench/engine/tick.ts#runTick`; `lat.md/simulation.md#Tick ordering`, `lat.md/tools.md#Observations`.
