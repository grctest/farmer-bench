# Gate 6 — Observable and actionable (sugar_beet)

Verdict: **Partial.** Quality and clamp age are visible with resolvable tool names, but the hard
harvest window, standing-crop frost, clamp frost and lift-quality risks are not disclosed before the
irreversible loss.

## Trace tuple

| Element | Sugar-beet trace | Evidence class |
|---|---|---|
| Public tool/action and schema | `get_observation`, `get_field_status`, `get_storage_status` (read-only `observe` domain, phase `*`) | source-verified |
| Registration/availability predicate | `observabilityToolEntries` order 1.5 (`get_field_status`), 7.5 (`get_crop_guide`); `observeToolEntries` order 0 | source-verified |
| Handler | `getFieldStatus`, `buildObservation` | source-verified |
| Engine mutation | None (read-only) | source-verified |
| Scheduler/Night caller | Observation is rebuilt per round and after each tick | source-verified |
| Persisted state | Reads stand, `storageQuality`, `fieldHistory`, contracts | source-verified |
| Observation/alert | Sugar-beet note with 11–21% sugar / 4–20% tare / US No. 1–2 thresholds and 0.75–1.2 value factor; root-lot row (sugar, tare, grade, clamp days, planned hold, frost protected, storage loss); `rootHoldingAlerts` at the 20-day catalog window; `CLAMP_HOLD_EXCEEDED` at >30 days; `CONTRACT_FALLBACK_APPLIED`; plow alert | source-verified |
| Recovery action | Named tools: `sell_spot` (holding alert), `deliver_to_coop` (clamp overrun), `sign_marketing_contract` (fallback), `start_work_order` (plow) | source-verified |
| Buyer/disposal gate | Advisory only; the alert names the enabling tool, the gate stays in the handler | source-verified |
| Ledger/NAV settlement | None (advisory, `settlementInput: false` for deadline rows) | source-verified |
| Exact source symbol | `plantingWindowDeadlines`, `observe.ts#rootHoldingAlerts` row builder, `rootHoldingWindowStatus`, `observe-alerts.ts#carryOverFieldMarkers`, `frostHarvestGate` | source-verified |

## Disclosed before loss

- Planting deadline: `planting_window:<field>:<crop>` deadline at the final planting run day with
  `enablingTool: plant_field`, `replantTool: get_replant_advice` and the late tiers.
- Crust/replant: sugar beet has a replant trigger and a `crustLossPct` telemetry field; the generic
  crust alert is emitted at ≥10% loss (`observe-alerts.ts`).
- Clamp age/quality: sugar, tare, grade, days, planned hold, frost-protected flag and storage loss
  are on the observation, with a 20-day alert and a >30-day alert.
- Contract fallback: an alert explains the 0.8× booking and names `sign_marketing_contract`.

## Not disclosed before loss

- **Harvest window deadline.** No `harvest_window` deadline row exists anywhere in
  `observe*.ts`; a beet stand maturing into a closing Nov 15 window is only told at booking time
  (`OUTSIDE_HARVEST_WINDOW`).
- **Standing-crop frost forecast.** No sugar-beet frost alert exists; the frost gate runs only when
  a harvest is booked, and the pumpkin frost alert is pumpkin-only.
- **Clamp frost forecast.** No alert reads the coming minimum against an unprotected clamp; frost
  loss appears only after the fact as `ROOT_FROST_EXPOSURE`.
- **Lift-quality risk.** The stony-ground handling alert is limited to potato and pumpkin; sugar beet
  gets no warning before a 6% unscoped-lifter breakage.
- **Actionable target defect.** The 30-day clamp alert names `deliver_to_coop`, which refuses root
  lots (`lot.unit !== 'bu'`). `validateRegisteredToolReference` proves the tool is registered, not
  that it can act on this lot.

Gate 6 is **Partial**.
