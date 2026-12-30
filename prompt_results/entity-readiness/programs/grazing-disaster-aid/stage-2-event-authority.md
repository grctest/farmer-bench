# Event authority

## Scope

`FORAGE_DISASTER_EVENTS` and `evaluateDisasterAid` require an active qualifying
event on the loss day.

## Complete trace

| Trace element | Detail | Source symbol | Evidence class |
|---|---|---|---|
| Allowlist | `FORAGE_DISASTER_EVENTS = ['drought','flood','winter_storm','forage_failure','heat_wave','cold_snap']` | `src/farmbench/engine/disaster-aid.ts#FORAGE_DISASTER_EVENTS` (13–20) | source-verified |
| Event window test | looks up `state.events` by `eventId + yearIndex`, rejects ids not in the allowlist, converts `clock.ticks` to the requested day and checks `startTick..expiresAtTick` | `src/farmbench/engine/disaster-aid.ts#eventCoversLossDay` (168–192) | source-verified |
| Public predicate | year-scoped wrapper used by filing, claim, status and insurance settlement | `src/farmbench/engine/disaster-aid.ts#disasterEventActiveOnDay` (194–200) | source-verified |
| Claim evaluation | calls `disasterEventActiveOnDay(state, eventId, lossDay)`; a non-matching day returns `UNLINKED_EVENT` | `src/farmbench/engine/disaster-aid.ts#evaluateDisasterAid` (425–434) | source-verified |
| Filing gate | `file_disaster_aid_documents` refuses a filing whose loss day is not covered (`UNLINKED_EVENT`) | `src/farmbench/tools/registry/logistics.ts` (2350–2360) | source-verified |
| Loss-day authority | claim uses `filing.lossDay` when a filing exists; a mismatching caller loss day returns `INVALID_LOSS` | `src/farmbench/engine/disaster-aid.ts` (419–424, 493–503) | source-verified |
| Catalog source of ids | events created with `eventId: definition.id` | `src/farmbench/engine/events.ts` (830–843) | source-verified |
| Catalog hazard gap | `severe_drought` is a live catalog hazard (`annual_probability` 0.1, 40 ticks, affected `weather/agronomy/livestock`) but is not in the allowlist | `src/farmbench/catalog/data/events/events.json`; `src/farmbench/engine/calibrated-weather.ts` (353–359) | source-verified |
| Ledger effect | none — this stage is a pure gate; refusal posts no ledger entry | `src/farmbench/tools/registry/disaster-aid.ts` (207–241 returns pre-posting) | source-verified |

## Evidence matrix

| Check | Result | Evidence class |
|---|---|---|
| Claim requires an active catalog event on the loss day | **Pass** — `eventCoversLossDay` validates both the event window and the allowlist membership | source-verified |
| Only forage-qualified event ids qualify | **Partial** — the allowlist is enforced, but omits `severe_drought`, the calibrated severe-drought hazard (GD-07) | source-verified |
| Caller cannot self-declare the event | **Pass** — event must exist in `state.events` with matching year and window | source-verified |
| Loss day comes from state | **Pass** — filing owns the loss day; caller mismatch returns `INVALID_LOSS` | source-verified |
| Off-event rejection is specific | **Partial** — engine returns `UNLINKED_EVENT`; the claim handler collapses it to `VALIDATION_ERROR` (GD-10); filing returns it directly | source-verified |

## Outcome

**Partially functional.** The event authority is live and state-backed, and the claim
cannot proceed without an active event on the persisted loss day. The gap is coverage:
`severe_drought` (and the `blizzard`/`wind` catalog hazards) can never ground a grazing
claim, and the claim surface reports off-event refusals only as a generic
`VALIDATION_ERROR`.

