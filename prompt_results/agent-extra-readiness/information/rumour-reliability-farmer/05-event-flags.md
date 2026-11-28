# Stage 5 — Event flags

Attending an event grants a knowledge flag that reaches a live consumer. **Works.** [source-verified] [runtime-probed]

- `attendEvent` returns an `AttendedEvent` with `flagId` and checks phase, owner hours and cash (`src/farmbench/engine/info-network.ts:423-462`).
- The tool persists `flagId` into `info.knowledgeFlags` (`src/farmbench/tools/registry/info-events.ts:50-79`) and dedupes repeat attendance (`ALREADY_ATTENDED`).
- `FARM_EVENT_OFFERS` has 5 offers with concrete flags (`resistance_management_workshop`, `grain_rescue_training`, `pesticide_licence`, `cdl_renewal`, `financial_management_course`) — `info-network.ts:464-501`.
- Probe: `knowledgeFlagReduction('resistance_management_workshop') = 0.15`; `adjustedRiskRate(1,['grain_rescue_training']) = 0.75`. [runtime-probed]

Verdict: flags are real state, not merely exported constants.
