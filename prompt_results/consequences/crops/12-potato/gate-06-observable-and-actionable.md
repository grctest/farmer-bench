# Gate 6 — Observable and actionable (potato)

Verdict: **supported**.

## Trace tuple

- Public read: `get_field_status`, `get_replant_advice`, `scout_field`, storage status.
- Handler: `observe.ts#buildObservation`, `observe-views.ts:2903` (potato cure forecast),
  `crop-quality.ts#rootHoldingAlerts`, `pests.ts#cropSprayWindowAlert` (potato window 10 days
  before/14 after flowering at 0.3 pressure, `pests.ts:1275-1284`), `observe-alerts.ts` plow and
  storage alerts.
- Disclosed: predicted cure grade + risk reason + curing days + storability; blight pressure at
  the window; root holding window exceeded with sale tool; plow obligation with
  `start_work_order`; bin heating with `manage_storage`.
- Ids/deadline/severity: field/lot ids are in each alert; the spray alert carries `deadlineDay`.
- Enabling tool resolution: `crop-quality.ts#rootHoldingAlerts` and the spray alert name catalog
  tools (`sell_product`, `spray_field`, `start_work_order`, `manage_storage`).
- Recovery reachable from the alert: yes.
- Ledger/NAV: none from a read.
- Exact symbols: `potatoFieldCureForecast` (`crop-quality.ts:211`), `cropSprayWindowAlert`.
- Evidence class: **source-verified**.

## Caveat

The cure forecast is a projection from the standing field; the actual lot cure record is stamped
at harvest. No runtime re-probe of the alert wiring.
