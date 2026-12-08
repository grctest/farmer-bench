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

Re-verified: `forageBudgetClosure` computes all five values (`src/farmbench/engine/forage.ts:1511-1592`) and `forageAlerts` still emits the generic message at `1645`, keyed only on `closure.emergencyFeedKg > 0` at `1641` (source-verified).

Fix assessment: needs improvement - the alert return type has no payload or `enablingTool` field (`src/farmbench/engine/forage.ts:1595-1600`), the alert is spread into observation alerts (`src/farmbench/engine/observe-views.ts:3411`), and `registry-work-order-forage.ts:347` reduces it to ids. Extend the alert shape (and its consumers) or add a bounded `details` object; `manage_forage` is a registered tool (`registry-work-order-forage.ts:38`), so the suggested enabling tool is correct.

## Resolved / not reproducible

- **F19-02 (forage head-day budget alerts not bound to herd consumption):** current
  `forageBudgetClosure` derives demand from `winterStoredForageDemand` (ration
  hay/silage per head-day × head) and the alert keys on `emergencyFeedKg`. It binds
  to herd consumption now. Confirmed in source.
- **F19-01 (pollination settlement at harvest):** `agronomy.ts:1242,2047` and
  `crop-completion-harvest.ts:1200` both read `effectiveHives` for the pollination
  factor. Confirmed at the current symbol owner.

Re-verified: F19-02 - `winterStoredForageDemand` (`src/farmbench/engine/forage.ts:1486-1509`) drives `forageBudgetClosure` and the alert gate at `1641` (source-verified). F19-01 - the hives are counted at `src/farmbench/engine/agronomy.ts:1242` and the resulting `pollination` field is written at `2047`, with the harvest path at `src/farmbench/engine/crop-completion-harvest.ts:1200-1207`; `rentedHivesForField` is added on both paths (`bees.ts:805-829`) (source-verified).

Correction: `agronomy.ts:2047` is the `pollinationFactor` field on the advanced stand, not a direct `effectiveHives` read - the count is computed at `1242` and consumed at `2047`. The resolution conclusion is unchanged.

## Enhancement pass summary

| Finding | Disposition | Severity |
| --- | --- | --- |
| F19-A | Confirmed (fix improved) | Low |
| F19-02 | Confirmed resolved | - |
| F19-01 | Corrected (citation role at 2047) | - |

Counts: confirmed 2, corrected 1, invalidated 0, new 0. No new defect was proven in the two-enterprise seam; runtime not re-probed.
