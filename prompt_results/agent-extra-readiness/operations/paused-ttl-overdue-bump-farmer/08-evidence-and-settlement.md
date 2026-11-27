# 13 — Evidence and settlement

## Question
Does a fixed `--seed 1` season produce observable evidence that this slice holds, or is it cosmetic?

## Persona framing
AI agent pausing orders through breakdowns/operator gaps, counting nights to the TTL, letting work go overdue, watching the nightly priority bump, then repairing machines and reactivating work to test bounded resume.

## Probes actually executed
- Executed `--seed 1` `get_action_capacity` + `buildObservation` probe (shared harness): deadlines present (6), paused-order fields present in capacity result.
- No 365-day TTL/bump replay was run; all TTL/bump/bypass conclusions are source-verified with live-caller chains, not runtime observations.

## Settlement summary
TTL and bump are live mechanics; the bounded decision is bypassed by the night pass and generic cancel, so the bounds are only partly authoritative.

## What remains unverified
No live model provider was invoked (no operator authorization). No full 365-day `--driver scripted_farm_year` replay was treated as evidence for this narrow lens; stage conclusions rest on the cited live-caller chains and the probes listed above. Where no probe is listed for a stage, that stage is source-verified only.
