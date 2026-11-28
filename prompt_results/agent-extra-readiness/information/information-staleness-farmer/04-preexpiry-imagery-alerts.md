# Stage 4 — Pre-expiry imagery alerts

`imageryAlerts` fires before expiry, not only after a record is stale. **Works — suspected seam fixed.** [runtime-probed] [source-verified]

- `IMAGERY_EXPIRY_WARNING_DAYS = 2`; `imageryAlerts` filters `days < 0 || days <= IMAGERY_EXPIRY_WARNING_DAYS` and emits `expires in N day(s)` for `days >= 0` — `src/farmbench/engine/imagery.ts:82-83,356-378`.
- Probe (order expiring day 10, clock day 8): `[{"id":"imagery:IMG-f1-0-8-1","message":"Imagery reading for f1 expires in 2 day(s)","severity":"medium","enablingTool":"order_imagery","daysToExpiry":2}]`. [runtime-probed]
- Live caller: joined into `buildObservation` at `src/farmbench/engine/observe-views.ts:2930`, and surfaced via `manage_imagery action:status` (`registry/imagery.ts:94-98`). [source-verified]
- Design intent: `lat.md/crops.md#Precision imagery and decision support`. [committed-artifact]
