# Findings and fixes - irrigation controller

No runtime probe was run.

| ID | Severity | One line |
|---|---|---|
| IR-F01 | Medium | The timer proposes an irrigate order but auto-activation is opt-in and needs an operator |
| IR-F02 | Low | Timer can create an order when backup power is insufficient (only activation checks backup) |
| IR-F03 | Low | Threshold is a soil-moisture percentage; prompt label is ambiguous |
| IR-F04 | Low | Prompt's "test-only callers" suspicion refuted (no fix) |

## IR-F01 - Activation seam (Medium)

- Where: `src/farmbench/engine/automation.ts` irrigation branch; `src/farmbench/engine/run-config.ts#autoActivateIrrigationEnabled`.
- Fix: default-on for controller runs, or make the observation state the proposed order id and the `activate_work_order` step conspicuously.
- Positive regression: controller + power + operator -> active order delivers mm.
- Negative regression: above threshold -> no order.

## IR-F02 - Power parity (Low)

- Where: irrigation branch order creation.
- Fix: add `automationLoadWithinBackup` before creating the order.
- Positive regression: outage + small generator -> no new order.
- Negative regression: adequate power -> order as today.

## IR-F03 - Threshold semantics (Low)

- Where: `automation.ts` moisture computation.
- Fix: document that `triggerPct` is a minimum soil-moisture percentage.
- Positive regression: dry soil below 40% triggers.
- Negative regression: wet soil above 40% does not.

## IR-F04 - Observation callers (Low, note)

- Where: `src/farmbench/tools/registry/operations.ts`, `src/farmbench/engine/observe-views.ts`.
- Fix: none.
