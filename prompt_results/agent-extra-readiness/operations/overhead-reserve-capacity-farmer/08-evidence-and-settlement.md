# Stage 8 — Evidence and settlement

## Question

Does a fixed-seed 365-day year show the reserve constraining dispatch in settled work, or is reported capacity cosmetic?

## Intended contract (docs)

`lat.md/scheduler.md#Capacity` presents the reserve as part of each phase's capacity; `lat.md/runner-scripts.md#Scripted farm driver` describes the public deterministic 365-day driver that settles real work through the tool surface; `README.md` notes the no-op smoke only checks clock plumbing, whereas `run --driver scripted_farm_year` exercises the lifecycle. The lens asks whether the reserve reaches settled work.

## What works

- A real 365-day season settles through the public driver: `bun probes/probe-year.ts` (which calls `runScriptedFarmYear('1')`) returns `outcome: completed`, `profitCents: 240167`, `terminalNavCents: 21374167`, `ticks: 1460`, `completedYears: 1`, `finalHash b5ec822f…` (`probes/out-year.json`). Work orders progress, post fuel/wear and settle crops through the live scheduler (`scheduler/index.ts:1140-1272`).
- The reserve figure itself is live and changes with the farm: `overheadReserveHoursForState` returns `1.36` at opening on seed 1 (`out-year.json`) and `2.36` after hiring two workers (`out-crew-slots.json`), so the *reported* metric responds to state.
- The tool surfaces reserve-adjusted numbers every phase (`get_action_capacity`, Stage 1) and the booking gate holds a slot back (`out-booking-gate.json`), so the reserve is not entirely inert.

## What is broken or missing for an AI agent

- **Settled work is not constrained by the published reserve.** The default tick path dispatches the full `fieldHours` (Stage 3, `out-reserve-binding.json`: `defaultDispatchedFullWindow: true`, order completes at `5.497h`), so the reserve that `get_action_capacity` reports (`1.36h/day`, `5.66h available`) never reduces real progress. The agent sees numbers that imply a tighter budget than the engine applies — reported capacity is cosmetic for phase hours.
- **No season-level evidence that the reserve bound anything.** The scheduler emits no reserve-specific notice (`grep` over `src/` shows none; `RESERVE_ALERT` is an unrelated market/auction code), and the year result carries no field recording reserve-adjusted versus dispatched hours. A fixed-seed replay cannot answer "did the reserve constrain this season?" from its artifacts.
- **The booking-path effect is narrow.** The reserve only changes a decision when an order is activated through `activate_work_order` (one crew slot held). Auto-dispatch — the path that actually advances the scripted year's queued work — overrides that limit (Stage 5/7). So even the one live effect is bypassed for most settled work.
- **This is adjacent to, but distinct from, general profitability.** The seed-1 scripted year here settles profitably (`240167c`), while the reference notes profitability floors remain an external-data gap; this audit makes no profitability claim and only reports the settlement as evidence that the reserve does/does not bind.

## Fix

1. Apply the fix from Stage 3 (wire `resolveOverheadReserveHours` into `createSchedulerSystem.dispatchHours`) so the published reserve shaves each phase's real progress budget; re-run `bun probes/probe-reserve-binding.ts` and assert `defaultIgnoresPublishedReserve: false`.
2. Emit a bounded `OVERHEAD_RESERVE_APPLIED` effect per phase (reserve hours, phase share, dispatched hours) and persist a season aggregate (total reserved vs dispatched hours) so `runScriptedFarmYear` output can evidence the binding.
3. Add a fixed-seed regression comparing two otherwise-identical seed-1 years — one with the default reserve, one with `overheadReserveHours: 0` — and assert different settled work/progress; today no such differential exists, which is why reported capacity can be cosmetic.

## Evidence citations

`src/farmbench/engine/scheduler/index.ts:1126-1146,1140-1272`, `src/farmbench/engine/scheduler/capacity.ts:139-162`, `src/farmbench/runner/scripted.ts#runScriptedFarmYear`, `README.md:5`; `--seed 1` probes `out-year.json`, `out-reserve-binding.json`, `out-crew-slots.json`, `out-booking-gate.json`.
