# 01 — Claim key

## Intent (docs)

`lat.md/enterprise-economics.md#Upkeep, insurance, and lending`: `preventedPlantingClaimKey` "dedupes one indemnity per policy/event/year so a multi-day event cannot pay repeatedly." `lat.md/events-markets.md#Events`: a catalog event carries a `startTick` / `expiresAtTick` window and stays active across days inside that window.

## Source path

- `preventedPlantingClaimKey` — `src/farmbench/engine/insurance-engine.ts:583` — key `pp_claim:<encoded policyId>:<encoded eventId>:<yearIndex>`.
- `claim_prevented_planting` — `src/farmbench/tools/registry/insurance.ts:840` — rejects when `state.scheduled` already holds the item id, or `programsState.funds[claimKey] > 0` (`ALREADY_FILED` at `...:1021`), and stamps `[claimKey]: 1` at `...:1107`.
- `settleDuePreventedPlanting` — `src/farmbench/engine/insurance-engine.ts:682` — re-checks the persisted `pp_claim` / `pp_acres` markers and the paid dedupe key before paying, then stamps `preventedPlantingPaidKey(dedupeKey)`.

## Observed runtime behaviour (seed `1`)

A `flood` event started on day 1 and expired after day 3 (`startTick: 0`, `expiresAtTick: 11`); a filed corn acreage report and a 40-acre 0.8-coverage policy `POL-REPEAT` were in state.

| Day | Call | Result |
|---:|---|---|
| 1 | `claim_prevented_planting { policyId:'POL-REPEAT', eventId:'flood', acres:20, guaranteeCentsPerAcre:99999999, factor:1 }` | `OK`; `claimKey: pp_claim:POL-REPEAT:flood:0`; `indemnityCents: 833448`; scheduled PP item `PP-POL-REPEAT-flood-0-1` (due day 93) |
| 2 | same event/policy/acres with `cropId:'corn'` | `ALREADY_FILED`; `itemId: PP-POL-REPEAT-flood-0-2`; reference `claimKey` back to `pp_claim:POL-REPEAT:flood:0` |
| 3 | same event/policy/acres with `crop:'corn'` | `ALREADY_FILED`; `itemId: PP-POL-REPEAT-flood-0-3`; same `claimKey` |

- `state.programsState.funds['pp_claim:POL-REPEAT:flood:0']` remained `1`.
- Scheduled prevented-planting items stayed at exactly `1` across all three days.
- The event was still active on each day (`isEventActive(state.events, 'flood', clock.ticks) === true`), so the second and third refusals are the claim-key guard, not an event-expiry refusal.
- Caller amount/factor overrides were ignored and echoed in `ignoredArgs: ['guaranteeCentsPerAcre', 'factor']`; the accepted indemnity is the engine value: `20 acres × 75,768c/ac × 0.55 = 833,448c`.

## State changes, rejection codes and score effect

- Day 1: one scheduled item and the marker `pp_claim:... = 1`; no ledger or NAV movement at filing.
- Days 2–3: no state change; rejection code `ALREADY_FILED`; no cash, receivable or NAV delta.
- Score effect of the three filings: one future indemnity of 833,448c, not three.

## Status

- Evidence class: `runtime-probed` (seed `1`) + `source-verified`
- Outcome: **pass** — `preventedPlantingClaimKey` dedupes per policy, event and year across all three filings.
