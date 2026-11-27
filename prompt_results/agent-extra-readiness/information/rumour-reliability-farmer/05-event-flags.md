# Stage 5 — Event flags

**Question:** does attending an event grant a knowledge flag that reaches the decision path?

**Source-verified — yes.** `src/farmbench/engine/info-network.ts#FARM_EVENT_OFFERS` (lines 465-501) lists five events; each has a `flagId` (e.g. `resistance_management_workshop`, `pesticide_licence`, `cdl_renewal`). `#attendEvent` (lines 423-462) returns an `AttendedEvent` with `flagId` and `recorded: true` when phase, owner hours and cash all clear; it fails with `WRONG_PHASE`, `NO_OPERATOR` or `INSUFFICIENT_FUNDS` otherwise. The live tool `info-events.ts#attend_event` calls it and appends the flag to `info.knowledgeFlags`, with an `ALREADY_ATTENDED` guard.

`knowledgeFlags` then reaches a live consumer: `src/farmbench/tools/registry/info-advice.ts:445-454` passes `adjustedRiskRate(1, info.knowledgeFlags ?? [])` into `fidelityMultiplier`, which changes both the advice `value` noise and the published `errorBand`. So the flag is not merely a stored badge — it changes an observable tool result and, through a delivered price signal, a bounded sale adjustment.

**Verdict:** functional. The nature of the change (domain-agnostic fidelity, not the named risk) is assessed in stage 6. No finding at this stage.
