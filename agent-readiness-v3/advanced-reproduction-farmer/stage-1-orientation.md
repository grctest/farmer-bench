# Stage 1 — Orientation

## Intended behavior

`lat.md/livestock-systems.md#Advanced reproduction` defines the seam; `lat.md/livestock.md#Herds` defines breedable herd state, and `lat.md/tool-catalog.md#Field and animals` says livestock mutation tools are advertised only once a herd exists. The agent should see which herds are breedable, what protocol/transfer state each carries, and pending AI before committing cash.

## What works now

- `get_advanced_reproduction_status` is registered (`phase:'*'`, read-only) and reports every herd with an `advancedReproduction` seam plus a `pending` count from `advancedReproductionAlerts` (`src/farmbench/tools/registry/advanced-reproduction.ts:82-106`).
- `get_observation` includes the pending-AI alerts in its `alerts` array (`src/farmbench/engine/observe.ts:922`). Seed-1 probe after a booking showed `"Timed AI due on H-002"` with `severity:'medium'`.
- Eligibility is readable indirectly: herd `breeding`, `healthPct`, `daysSinceBirth` and `advancedReproduction` are present on herd state (`src/farmbench/engine/state/herd-state.ts:183`, `:227`, `:33-58`), and `get_herd_status`/`get_observation` expose herd care and breeding fields.
- The status/alert tools reached `OK` in probes with no herd, with a layer herd, and with purchased cow herds; the seam is pure-read and never mutates state.

## What is broken / missing now

1. **No sustainable breedable herd (AR-01, Critical).** `buyLivestock` with `adult:true` (or `ageDays >= 450`) is the only way to clear the cow `minAgeDays: 450` floor (`src/farmbench/engine/livestock-breeding.ts:32-37`), but it computes `bornYearIndex = floor((yearIndex*365 + day - ageDays)/365)` (`src/farmbench/tools/livestock/registry-livestock-sales.ts:874-884`, `:989-1002`), which is negative on day 1. The genetics-record invariant (`optionalDate` requires year >= 0) then throws `TypeError: genetics record … is invalid` on the very next phase advance (`src/farmbench/engine/state/invariants-advanced-systems.ts:869-888`, `:1094-1105`). Seed-1 probe confirmed the crash at `end_phase`.
2. **Day-1-only window (AR-01, Critical).** Buying with no age leaves `daysSinceBirth` undefined, which `isBreedingReady` defaults to `minAgeDays` (`src/farmbench/engine/advanced-reproduction.ts:66-95`), making the herd breedable on day 1. At the first Night `livestock-tick` sets `daysSinceBirth = (?? 0) + 1` (`src/farmbench/engine/livestock-tick.ts:399-401`); from day 2 the herd is `1` day old and never reaches `450` within 365 days. Probe: day-1 sync `OK`, day-13 second protocol `BREEDING_NOT_READY`, `manage_livestock action='breed'` `REBREEDING_TOO_SOON`.
3. **Eligibility is not published by the repro tool itself.** `get_advanced_reproduction_status` returns only protocol/transfer arrays and a pending count; there is no `eligible`/`ready`/`reason` field, so the agent must infer readiness from raw herd fields and the silently-applied `?? minAgeDays` default. A reader cannot tell from the tool output why a herd is or is not breedable.

## Exact fixes

- In `buyLivestock` (`src/farmbench/tools/livestock/registry-livestock-sales.ts:989-1002`), clamp the computed birth date to the run epoch or omit `bornYearIndex`/`bornDay` when `bornOrdinal < 0` so an adult purchase cannot create an invalid genetics record; alternatively allow `isYear(-1)` for synthetic founders. Add a test that buying `adult:true` then advancing a phase does not throw.
- Introduce a genuine aging path: a purchased young replacement must accumulate `daysSinceBirth` across Nights and become breedable at 450 days, or provide a documented "mature replacement" action that sets a valid epoch birth date. Without this, the whole breeding tree is a day-1 trick.
- Add `eligible`, `reason`, and `protocolDue` fields to `get_advanced_reproduction_status` derived from `isBreedingReady` and `advancedReproductionAlerts`, so orientation is a single tool call.

## Findings

AR-01.
