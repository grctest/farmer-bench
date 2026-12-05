# Stage 1 — Orientation

Gate verdict: **Partially functional** (source-verified). Status reads are complete for sessions/resistance/fridge/weights; "next session" guidance exists via alerts, but cold-chain recovery guidance points at the wrong tool.

## Evidence matrix

| Tool/schema | Registration | Handler | Mutation | Night caller | State | Observation | Ledger/NAV | File:symbol | Class | Gate |
|---|---|---|---|---|---|---|---|---|---|---|
| `manage_herd_work action=status` M/A/E | `herdWorkToolEntries` order 116.1 (`tools/registry/herd-work.ts:88-244`), livestock-only via `LIVESTOCK_ONLY_TOOLS` (`registry.ts:738`) | `herdWorkFor`, `vaccineEfficacy`, `herdWorkAlerts` ids | none | `advanceHerdWorkNight` writes fridge | `extendedSystems.herdWork` | sessions, resistance, `fridgeTempC/Excursions`, efficacy, alert ids | none | `herd-work.ts:223-237 case 'status'` | source-verified | Observable |
| `get_herd_status` `*` | foundation | paged herd reader, `bcsTrend` (`foundation.ts:440`) | none | tick condition | herd incl. avgWeight/conditionScoreHistory | weights/condition | livestock NAV lines | `tools/registry/foundation.ts:1006` | source-verified | Observable |
| `get_welfare_report` `*` | `animalCareToolEntries` order 91 | `herdWelfare`/`farmWelfare` + `bcsTrend` if history | none (derived) | tick health/condition | herd health/condition | welfare index + trend | premium multiplier (derived) | `tools/registry/animal-care.ts:803-845` | source-verified | Observable |
| `track_condition mode=start|stop` M/A/E, livestock-gated (`available: livestock>0`) | order 91.5 | seeds/clears `conditionScoreHistory`, returns `bcsTrend` | history seam only | Night tick appends via `nextBcsHistory` (`livestock-tick.ts:1671`) | herd history (≤14 via `nextBcsHistory`) | start payload trend | none | `animal-care.ts:849-901` | source-verified | Executed |

## Trace
- Status names due sessions only indirectly: `herdWorkAlerts` (due incomplete sessions + fridge excursion, `engine/herd-work.ts:602-645`) is folded into observation via `observe-views.ts:3414`; status tool itself returns alert **ids only** (`herd-work.ts:234`), forcing a second read for messages/enabling tools. Enabling tool for fridge alert is `manage_herd_work` — which has no power/fridge action (stage 5).
- Drench history read path: status exposes `drenchResistance` map but not `lastDrenchProduct` (persisted, engine-only) — agent cannot see rotation state it is being scored on except by inferring from last drench result. Low/Medium observability gap (HW-F).
- Weights/condition consistency: `runWeighSession` writes both `avgWeightKg` and a BCS history entry; tick recomputes `conditionScore` from weight/health each tick (`livestock-tick-helpers.ts:287-306`), so status reads post-session are the tick's truth, not the weigh stamp — good.

## Gate assessment
Exposed ✓, Reachable ✓ (livestock-gated correctly), Observable ~ (alert ids, missing rotation readout, fridge enabling tool wrong).
