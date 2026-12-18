# Stage 6 — Observation and alerts (`compost`)

Result: **partially functional** (window/stage not disclosed — F-03). Evidence class: **source-verified**.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | pass | `get_amendment_status` (phase `*`, readOnly) and `buildObservation` alerts provider-visible. |
| Reachable | pass | No prerequisites; readable every phase. |
| Executed | pass | Handler reads live `field.amendments`; alerts projected into `Observation`. |
| Effective | partial | Inventory/effect disclosed; **application window and current stage are not** (F-03). |
| Observable | partial | Expiry/over-apply alerts live; rejection gives no reason/enabling tool/window (F-01). |
| Settled/durable | pass | Reads are derived from persisted state, not caller labels. |
| Repeatable/economical | pass | Deterministic projections. |

## Complete trace

- **Public tool/action + schema:** `get_amendment_status` / `get_amendment_status`, domain `field_work`,
  order 24.96, phase `*`, `readOnly: true`. Provider schema (generated read tool) keeps `field_id`
  (description names "field") plus paging/unmodelled keys echoed as `ignoredArgs`.
- **Registration / availability:** `tools/registry/soil-amendments.ts#soilAmendmentToolEntries[1]`.
- **Handler:** `get_amendment_status.invoke` → `field.amendments ?? []`,
  `amendmentUptakeFactor`, `amendmentWaterFactor`, `amendmentNitrogenCredit` — all from current state/clock.
- **Engine mutation:** none (read-only).
- **Scheduler/Night caller:** none; `engine/observe-views.ts#soilAmendmentAlerts` is called from
  `buildObservation` alert assembly (`observe-views.ts#5079`).
- **Persisted state / invariants:** records + clock; no caller-supplied quantity/identity.
- **Observation/alert (`engine/soil-amendments.ts#amendmentAlerts`):**
  - `amendment:over_applied:<field>:<record>` (severity medium) when
    `overApplicationPenaltyCents > 0`, `enablingTool: 'apply_soil_amendment'`.
  - `amendment:expiring:<field>:<record>` (severity low) when remaining ≤ `AMENDMENT_EXPIRY_ALERT_DAYS` (30).
  - Uses authored `amendmentEndOrdinal`, not capped `untilDay` (prior shrink bug resolved).
- **Ledger/NAV settlement:** none at read time.
- **Exact symbols:** `tools/registry/soil-amendments.ts#get_amendment_status`;
  `engine/soil-amendments.ts#amendmentAlerts/#AMENDMENT_EXPIRY_ALERT_DAYS/#amendmentEndOrdinal`;
  `engine/observe-views.ts#soilAmendmentAlerts`; `engine/observe.ts#buildObservation`.

## Disclosure gaps

`inventory` and unit are disclosed by `get_inventory`/observation; `rate` is fixed (whole-field acre
rate, no caller rate to disclose); but the **out-of-window rule is engine-only**:
`AMENDMENT_OUT_OF_WINDOW_STAGES` and `amendmentApplicationInWindow` have no live caller other than
`applySoilAmendment`, and neither `get_amendment_status` nor `buildObservation` publishes the window,
the current crop stage, or the next enabling action when the window is closed. An agent cannot preflight
a late application and instead receives the misclassified F-01 rejection. Fix F-03 adds a
`applicationWindow` block to status and rejection data.

An expired record is still returned verbatim by `get_amendment_status`, so a stale record is visible
(not hidden), but it also holds a cap slot (F-04).
