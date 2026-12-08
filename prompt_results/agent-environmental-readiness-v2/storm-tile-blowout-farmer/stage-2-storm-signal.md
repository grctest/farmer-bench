# Stage 2 — Storm signal

Do `stormTileBlowoutProbability` / `tileBlowoutProbability` make a storm raise real blowout risk?

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Yes | `get_drainage_status.blowoutProbability` (`src/farmbench/tools/registry/infrastructure.ts:936-953`) |
| Reachable | Yes | same tool, phase `*` |
| Executed | Yes | `stormTileBlowoutProbability` called with day rain and wind (`infrastructure.ts:938-952`) |
| Effective | Yes | storm intensity multiplies base risk (`src/farmbench/engine/tile-drainage.ts:532-555`) |
| Observable | Yes | numeric probability per field |
| Settled/durable | Yes (roll is live; the tool's displayed number does not drive it) | `blowoutProbabilityForField` → roll (`src/farmbench/engine/agronomy-field-weather.ts:177-190`); the status tool calls `stormTileBlowoutProbability` directly with regional weather (`infrastructure.ts:938-952`) — see NEW-01 |
| Repeatable/economical | Yes | deterministic from seed/day |

## Trace

- `tileBlowoffProbability` base: `0.01 + rainPush*0.1 + slopePush*0.04 + conditionPenalty*0.2 +
  agePenalty + outlet + controlPush`, clamped 0..0.9 (`tile-drainage.ts:486-509`).
- `stormTileBlowoutProbability` computes `stormIntensity = max(min(1, rain/25), min(1, (wind-8)/12))`
  and returns `base * (1 + stormIntensity*1.4)`, clamped to 0.95 (`tile-drainage.ts:532-555`).
- Live per-field wrapper `blowoutProbabilityForField` returns 0 when no tile is installed, and uses
  the storm function when `storm === true` (`agronomy-field-weather.ts:70-98`).
- The nightly/tick roll calls it with `storm: true` and local rain/wind (`agronomy-field-weather.ts:177-190`).

## What works

A heavy-rain or high-wind day meaningfully raises the probability (up to 2.4× the base), and that
probability is exactly what the seeded `uniform` roll is compared against. This is a real signal,
not a notice.

## What is broken or missing

None found. Ordinary days collapse to the base rate because `stormIntensity` is 0 without rain or
wind, so the `storm: true` flag does not fabricate a storm.

## Source symbols

`src/farmbench/engine/tile-drainage.ts#stormTileBlowoutProbability`,
`src/farmbench/engine/agronomy-field-weather.ts#blowoutProbabilityForField`. Evidence class: source-verified.
