# Findings and fixes

Fixed setup: seed 42, current ruleset, "standard diversified farm", 365-day horizon, runtime **not re-probed**.

Ranked Critical / High / Medium / Low. No Critical, High or Medium findings were proven.

## F19-A (Low) — Forage budget alert hides the computed head-day shortfall

- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/forage.ts#forageAlerts` (lines 1639-1648); `#forageBudgetClosure` (lines 1511-1592)
- **Why:** `forageBudgetClosure` already computes `coverShortfallHeadDays`,
  `coverHeadDays`, `targetHeadDays`, `emergencyHayKg` and `emergencySilageKg`, but
  the alert message is the generic "Usable hay/silage stock is below the winter
  feed budget". An agent cannot see how short it is or which feed is missing from
  the alert stream alone, even though the numbers exist.
- **Exact fix:** In `forageAlerts`, include the closure numbers in the message and
  payload, e.g. `coverShortfallHeadDays`, `emergencyHayKg`, `emergencySilageKg`,
  and `enablingTool: 'manage_forage'`.
- **Positive regression:** set a winter budget above usable stock; the alert
  reports the exact shortfall head-days and the hay/silage kg needed.
- **Negative regression:** with stock above budget, no cover alert is emitted and
  `coverShortfallHeadDays` is 0.

## Resolved / not reproducible

- **F19-02 (forage head-day budget alerts not bound to herd consumption):** current
  `forageBudgetClosure` derives demand from `winterStoredForageDemand` (ration
  hay/silage per head-day × head) and the alert keys on `emergencyFeedKg`. It binds
  to herd consumption now. Confirmed in source.
- **F19-01 (pollination settlement at harvest):** `agronomy.ts:1242,2047` and
  `crop-completion-harvest.ts:1200` both read `effectiveHives` for the pollination
  factor. Confirmed at the current symbol owner.
