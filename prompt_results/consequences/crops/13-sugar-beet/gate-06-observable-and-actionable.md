# Gate 6 — Observable and actionable (sugar beet)

Verdict: **supported** with one missing channel.

## Trace tuple

- Public read: `get_field_status`, `get_replant_advice`, storage status, market quotes.
- Handler: `observe.ts#buildObservation`, `observe-views-slices.ts:165,244`
  (`rootHoldingWindowStatus`), `observe.ts:411` (`rootHoldingAlerts`),
  `tools/registry/observability.ts:991` (sugar/tare status), plow alert
  (`observe-alerts.ts:1108`).
- Disclosed: holding days vs window, clamp condition/frost protection, sugar/tare, plow
  obligation with enabling tool, planting deadline/temperature warnings.
- Missing channel: there is no defoliation alert because there is no defoliation action (SB-4).
- Ids/deadline/severity: each alert carries the field/lot id and a severity; the plow alert names
  `start_work_order`.
- Recovery reachable from the alert: yes (till, protect clamp, sell).
- Ledger/NAV: none from a read.
- Exact symbols: `rootHoldingAlerts`, `sugarBeetQuality` readout.
- Evidence class: **source-verified**.

## Caveat

The clamp status reports the caller-declared condition (SB-2); the sugar/tare figures are the
persisted lot values. No runtime re-probe.
