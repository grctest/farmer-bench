# Verification - ventilation controller

## Method

Source-first audit of the current tree. Verified in this session:

- Profile: 1,800,000c / 120,000c / 4 kW / 0.75 h saved / 0.25 h hands / min 40 head / rule `frost_heater` (`src/farmbench/engine/automation-profiles.ts`).
- `applyAutomationEffect` case `ventilation_controller` -> `autoVentilation`: non-range herds get `healthPct = min(100, healthPct + 0.5)` and a notice; no temperature, humidity, airflow or density input (`automation-effects.ts`).
- Purchase gates, Night advisory/power paths, wear/service, load and observation are shared with the audited automation framework.
- `frost_heater` is a valid rule kind (`state/advanced-systems-state.ts`).

## Not verified

- Any runtime execution or economic outcome (no probe).
- Asset resale.
- The session filesystem intermittently returned I/O errors; retries succeeded where results are cited.
