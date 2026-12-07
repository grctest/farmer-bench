# Stage 1 — Orientation

Does the status/offer tool disclose offerings, season, headcount gate and the policy requirement?

**Result: partially functional (disclosure gap).**

## Probe

- Command (not executed): `bun run farmbench -- --seed 42 --scenario standard --days 365`
- Fixed seed: 42. Ledger delta: not measured.

## Evidence matrix

| Claim | Source symbol | file:line | Evidence class |
| --- | --- | --- | --- |
| Tool exists and accepts `offeringId`/`heads` | `offer_agritourism` | src/farmbench/tools/registry/diversification.ts:150-187 | source-verified |
| Status publishes the offering catalogue (price, season, per-offering max heads) | `get_enterprise_status` → `offerings` | src/farmbench/tools/registry/diversification.ts:555 | source-verified |
| Per-offering season window and max heads are in the catalogue | `AGRITOURISM_OFFERINGS` | src/farmbench/engine/diversified-enterprises.ts:33-74 | source-verified |
| >20-head non-crop policy requirement | `nonCropCoverageForAgritourism` | src/farmbench/engine/programs.ts:1102-1122 | source-verified |
| Farm-wide 80 head/day and 8 owner-hour/day caps | `MAX_AGRITOURISM_HEADS_PER_DAY`, `MAX_AGRITOURISM_OWNER_HOURS_PER_DAY` | src/farmbench/engine/diversified-enterprises.ts:264-266 | source-verified |

## Trace notes

The offering catalogue is exposed, including each offering's season and per-event head cap. But the status payload does **not** publish the >20-head non-crop policy requirement, the 80 head/day farm cap, the 8 owner-hour/day cap, or today's already-booked heads/hours. The agent only learns these from an `INSURANCE_REQUIRED`/`CAPACITY_EXCEEDED` rejection. Recoverable, but hidden until failure.
