# Custom baling (`baling`) - individual-entity readiness audit

Prompt: `prompts/plan-prompt/contractors-05-custom-baling.md`
Evidence base: **source-only**; no runtime probe. Ruleset `realism_v1`, 365-day horizon.

## Overall verdict

**Fully functional technically (honestly recorded-only); economic result not established.**

Published terms match source: `BASE_RATE_CENTS.baling = 1400`, `PEAK_WEEK.baling = 24`, `BASE_POOL_CREW_DAYS.baling = 30`, 2.5x ceiling (3,500c/acre), 25% cancellation (`src/farmbench/engine/contractor-capacity.ts`).

## Enhancement pass

Verdict: Fully functional technically -> unchanged. Counts: confirmed 0,
corrected 2, invalidated 0, new 1 (CB-F01). Two stage-matrix claims were wrong
against current source and are corrected below: the recorded-only hint is
`haul_load`, not `bale_straw`, and the booking horizon is eight weeks, not
nine. The prompt's remaining caveat BA-01 ("immediate baling creates real
feed") was **not reproduced**: the immediate baling branch applies no field
effect (`hire-contractor.ts:845-1084`), and the completed `bale_straw` order it
appends is never run through a completion hook (the scheduler only settles
orders it progressed, `scheduler/index.ts:2343-2428`). Runtime not re-probed.

## Stage matrix

| # | Stage | Verdict | Evidence |
|---|---|---|---|
| 1 | Service discovery | Fully functional | service id + "Custom baling" |
| 2 | Recorded-only honesty | Fully functional | `RECORDED_ONLY_CONTRACTOR_SERVICES` (`hire-contractor.ts:60-64`); the recorded-only response sets `nextEnablingTool: 'haul_load'` (`:684`), not `bale_straw` - `bale_straw` is only the work-order operation mapping (`:778`); see CB-F01 |
| 3 | No field effect | Fully functional | the hire books crew-days and debits one locked cost; hay curing/wet-baling quality risk stays with the farmer |
| 4 | Capacity windows | Fully functional | peak 24, 3-week spread, 30 crew-days |
| 5 | Booking/lead time | Fully functional | Eight-week horizon (offsets 0..7; `startWeek > currentWeek + 7` rejected, `hire-contractor.ts:493-528`), integer acres |
| 6 | Pricing/reputation | Fully functional | rate curve, 2.5x cap |
| 7 | Quality risk remains | Fully functional | curing/moisture handled by the forage system, not the hire |
| 8 | Cancellation/failure | Fully functional | 25% penalty, -3 standing |
| 9 | Profit/invariants | Not established | paying for crew-days that move nothing is economically questionable |

## Findings

No material finding in the original pass; the recorded-only limitation is
stated in the tool description and points at
`manage_forage`/`schedule_delivery`/`haul_load` (`hire-contractor.ts:199`).

### CB-F01 - Recorded-only baling response points at `haul_load` instead of `manage_forage` (Low)

- Where: `src/farmbench/tools/registry/machinery/hire-contractor.ts:684` and `:1163-1165` set `nextEnablingTool: 'haul_load'` for every recorded-only service (baling, hauling, trucking); the baling operation is `bale_straw` (`:778`).
- Why: for baling, the next real step is curing/baling the windrow through `manage_forage`; `haul_load` moves grain and does nothing for hay. An agent that follows the hint wastes a call and may haul the wrong commodity. It is only a hint - no state changes - so Low.
- Fix: branch the hint per service (`baling: 'manage_forage'`, `hauling/trucking: 'haul_load'`) in both the booked and immediate responses, or publish a per-service `nextEnablingTool` map beside `RECORDED_ONLY_CONTRACTOR_SERVICES`.
- Positive regression: a baling booking response names `manage_forage`; a trucking booking still names `haul_load`.
- Negative regression: no hint names a tool that is unavailable in the current phase/domain.

Method: [verification.md](verification.md).
