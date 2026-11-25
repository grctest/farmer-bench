# Stage 6 — Observation

**Design intent.** `lat.md/tools.md#Observations`: agents must perceive scheduled work, deadlines and notices in time to change a decision.

**Exposed / reachable.** `buildObservation` (`observe.ts:667`) surfaces scheduled delivery deadlines, notices, the previous-day result and reputation. `processorPickupRisk` is typed on `HerdObservation` (`observe.ts:231`) and populated in `herdDecisionProjection` (`tools/registry/foundation.ts:473`). The `PROCESSOR_PICKUP_MISSED` notice is emitted on the miss day (`livestock.ts:621-628`) and appears in the notices view (capped, `observe-views.ts:1843-1859`). `get_weather_forecast` supplies the underlying rain/heat inputs.

**Broken / missing.** `processorPickupRisk` is computed from `herd.pickupMisses >= 2` — a historical outcome count, not a forecast risk — so it cannot warn before a sale. The miss notice arrives after the receivable has already been cut and rescheduled. `PROCESSOR_PICKUP_MISSED` is not in `NOTICE_TOOL_BY_CODE` (`observe-alerts.ts:1407-1432`), so the surfaced notice has no `enablingTool`. There is no observation field for `pickupDay`, `scheduledId`, expected discount or processor slot availability tied to a specific scheduled receivable.

**Fix.** Replace/supplement `processorPickupRisk` with a forward `pickupOutlook` derived from `processorPickupOutcome` on the scheduled day; map the miss notice to an enabling tool; add pending-scheduled-pickup lines with `pickupDay`, `amountCents`, `weatherSeverity`, `expectedDiscountPct`.
