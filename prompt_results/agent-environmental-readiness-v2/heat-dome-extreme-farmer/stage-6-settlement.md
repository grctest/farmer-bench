# Stage 6 — Settlement

**Generic heat settles; the dome's own band and assistance do not.** Temperature-driven heat reduces bushels and revenue, but no indemnity or dome-magnitude loss reaches cash.

## Design intent

`lat.md/crops.md#Yield and harvest` describes heat into yield; `lat.md/information-programs.md#Insurance` describes crop-loss claims and disaster aid; the persona asks whether dome effects flow into bushels, revenue and disaster assistance "where applicable".

## What works

- Flowering heat factor and heat-kill gate mutate stand quality/history (`agronomy.ts:1022-1038,1109-1136,1204-1208`), and harvest derives bushels from `yieldPotential × cumulativeQuality` (`crop-completion.ts:815-868`), mints graded lots and settles them to cash via `sell_spot`; dual-basis NAV marks the result (`scoring.ts#scoreFarmRun:718`).
- Fire event losses post balanced ledger entries (`events.ts:361-386`), and non-crop machinery claims use `eventLossCents` (`non-crop-insurance.ts:499`), showing the settlement plumbing for event-derived cash exists.

## What is broken / missing for an AI agent

- The heat dome's `cornPollinationLossPerDay` band is not used by crop settlement (stage 4), so a dome record by itself adds no bushel loss beyond the weather that triggered it; `eventLossCents` is never called for `heat_dome`.
- Disaster aid recognizes `heat_wave` for feed/grazing (`disaster-aid.ts:17`, `FORAGE_DISASTER_EVENTS`) and prevented planting recognizes `heat_wave` (`insurance-engine.ts:35`), but neither list includes `heat_dome`; a heat-blasted standing crop has no dome-keyed claim path.
- `scoreEventResponse` (`events.ts:393-...`) and the revealed-stage helpers are not wired into a real response tool, so there is no scored mitigation action for the dome.

## How to fix

Add a state-derived heat-yield indemnity keyed to `heat_dome` (72-hour notice, measured stand loss, no caller-supplied amount), key disaster-aid/prevented-planting lists to the dome id where applicable, and route `eventLossCents` with the dome magnitude through that path. Wire a real heat-response tool with a scored outcome, keeping all amounts engine-derived per the post-v2 remediation pattern in [[lat.md/agent-readiness#Agent readiness audits]].

Citations: [[lat.md/information-programs#Insurance]], [[lat.md/events-markets#Event magnitude and breadth]], [[lat.md/scoring#NAV and outcomes]].
