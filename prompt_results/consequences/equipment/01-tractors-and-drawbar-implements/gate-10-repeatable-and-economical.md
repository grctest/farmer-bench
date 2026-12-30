# Gate 10 — Repeatable and economical

**Verdict: Fully functional (source-derived).** No harness fault is reachable in
the source; a second season re-enters the same terminal-state paths. Economics
are stated as source-derivable bounds, not measured cash (no probe run).

## Trace tuple

| Element | Evidence |
|---|---|
| Public tool / action | Full seasonal loop: `buy_machine`/`lease_machine`, `configure_machine`, `start_work_order`, Night ticks, `repair_machine`, `sell_machine`/auction, `get_upkeep`, `get_nav_breakdown`. |
| Registration / availability predicate | `machineCapabilityVerdict` + `workWindowGateForDispatch` + `operatorQualifiedForOperation`; failing paths return codes, not throws. |
| Handler | All reducers return `{ state, code, data }`; guard paths return early (`IMPLEMENT_INCOMPATIBLE`, `DUE_SERVICE`, `FUEL_EMPTY`, `MACHINE_GROUNDED`, `SHED_FULL`, `NOT_READY`). |
| Engine mutation | Persisted seasonal loop: condition, hours, service clocks, calibration ordinals, soil; year-scoped counter resets where designed (cold exposure, lay-up). |
| Scheduler / Night caller | `advanceWorkOrder` auto-cancels paused orders after `AUTO_CANCEL_PAUSED_DAYS` or a closed window; no throw path. |
| Persisted state | End of season: condition, hours, worn implements, compaction, debt survive to year 2 (Gate 5). |
| Observation / alert | `get_machinery_status`, `get_upkeep`, `get_field_status` disclose the carry. |
| Recovery action | The year-2 repairs, calibrations and lay-up are the same public tools. |
| Buyer / disposal gate | The year-2 resale/auction consumes the same condition truth. |
| Ledger / NAV settlement | `computeNav` / `forcedLiquidationNav` re-derive from persisted values each year. |
| Exact symbols | `src/farmbench/engine/scoring.ts#computeNav`, `#forcedLiquidationNav`, `#scoreFarmRun`; `src/farmbench/engine/scheduler/carry-over.ts#autoResumeDecision`; `src/farmbench/engine/machinery.ts#machineServiceOverdue`. |
| Evidence class | source-verified. |

## Economics: support cost vs economic viability

- **Support-cost evidence (separate)**: labour hours for `calibrate_equipment`
  (0.5–1 h), `clean_implement` (1 h) at the worker wage; parts (`oil_filter`
  2500 c, `drive_belt` 4000 c, `hydraulic_hose` 3200 c, `bearing` 5500 c,
  `shear_pin` 800 c); shop bay 16 h with 4 h/job; dealer express ×1.5;
  parts delay 2 d off-peak / 5 d peak; `repair_machine` quote scaled by
  `conditionGain`; service Night charge = max(dealer 100-gain quote, NAV uplift).
- **Economic viability**: cost of deferral is real — condition drops (0.1 ×
  hours × wear factor), fuel rises (tyres 0.08, cultivator depth 0.03, weight up
  to 0.15, fouling up to 0.08), breakdown odds rise, breakage loses a pass, and
  compaction drags yield by up to 25 %. Repair net NAV is typically negative
  (`repairNetNavCents`), i.e. a repair is a recovery cost, not value creation.
- **Guard safety**: over-capacity requests return `SHED_FULL`, `LEAD_TIME_EXCEEDS_HORIZON`,
  `TIER_NOT_QUALIFIED`, `DUPLICATE_EQUIPMENT`; no path aborts the harness.
