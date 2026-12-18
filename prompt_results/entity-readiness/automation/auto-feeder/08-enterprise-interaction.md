# Stage 8: Interaction with the enterprise it serves

**Stage verdict: Fully functional** (with one Low finding) — evidence class **source-verified** (no runtime probe was performed).

The feeder's persisted delta is consumed by the herd tick, and every failure path emits a notice rather than failing silently.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | The interaction is engine-internal (Night loop), not a separate tool. |
| Reachable | PASS | Requires one linked herd with positive head and feed inventory, or a generator-backed power supply. |
| Executed | PASS | `autoFeed` mutates the linked herd's reserve; the livestock system then consumes it in the same tick order (scheduler before livestock in `CANONICAL_SYSTEM_ORDER`). |
| Effective | PASS | `herdHasTickReserves` reads the reserve each tick; a shortfall feeds the health/penalty path. |
| Observable and recoverable | PASS | `AUTOMATION_FEED_DELIVERED`, `AUTOMATION_FEED_HELD`, `AUTOMATION_NO_FEED`, `AUTOMATION_NO_HERD`, `POWER_UNAVAILABLE` and `AUTOMATION_RULE_ADVISORY` are all appended as notices. |
| Settled and durable | PASS | Reserve and value persist on the herd; NAV moves with the lot value. |
| Repeatable and economical | NOT VERIFIED | No season run. |

## Trace

- Delivery: `src/farmbench/engine/automation-effects.ts#autoFeed` (105–211), described in stage 5.
- Consumption: `src/farmbench/engine/livestock.ts#updateLivestock` (230–334) computes `feedNeeded = head × feedKgPerHead`, `feedConsumedKg = min(feedReserveKg, feedNeeded)`, reduces `feedReserveKg` and `feedReserveValueCents` proportionally, and flags `feedOk`-style shortage state.
- Per-tick gate: `src/farmbench/engine/livestock-tick.ts#herdHasTickReserves` (393–441): `feedNeedKg = head × daily_feed_kg_per_head / 4`, `feedOk = feedReserveKg >= feedNeedKg`; the returned boolean joins the penalty gates. Water shortages emit their own notice; feed shortage does not (it shows up through downstream health).
- NAV: `src/farmbench/engine/scoring.ts#collectRawSums` (771–779) adds `feedReserveValueCents` to the inventory bucket, so the feeder's transfer is NAV-neutral.
- Control behaviour: with no asset the rule only appends an advisory; with no feed the effect returns `AUTOMATION_NO_FEED` and no state change and no wear; with no power it returns a `POWER_UNAVAILABLE` notice and no effect.

## Entity-specific checks from the prompt

- Control Night with no asset, no power and no input leaves state unchanged: no farm-production state changes; notices and `lastAutomationNight` are appended, and an existing outage counter may still advance by one Night in `advancePowerNight`.
- Named downstream read consumes the persisted delta: yes, `feedReserveKg` is read by `herdHasTickReserves` and consumed by `updateLivestock`.
- A failed or unpowered feeder does not leave the enterprise silently unserved: it does not, because each path emits a notice. The herd can still go short if no one restocks feed, and there is no herd-level feed-shortage alert (only the feeder's `AUTOMATION_NO_FEED`), which is a bounded observation gap.

## Findings

- **AF-L1 (Low)** — if the linked herd disappears (sold or dead) while the rule and asset remain, `autoFeed` finds zero head and returns no notes and no state change; the execution row says `asset_executed:auto_feeder` with `applied: false`, but no `herd_missing`/advisory is emitted and the asset still counts toward the labour saving. The agent is not told to re-link or cancel.

Back to the [pack index](README.md).
