# Findings and fixes — robotic milker (`set_milking`) (renewed analysis, 2026-11-30 current-source trace)

Every claim below is **source-verified** by direct reads of current `src/`; no runtime provider, dispatcher probe or full test suite was run. Severity per prompt §6; each remaining finding has an exact file/symbol fix and positive/negative regression scenarios.

## Still open in current source

## RM-02 — MEDIUM — Effect is a stamp, not a milk-production change

**Finding.** `automation-effects.ts#autoMilking:237-268` sets `missedMilkings:0`, `lastMilkDay`/`lastMilkYear` and emits `AUTOMATION_MILKING_DONE` stating it creates no milk lot; the gated `dairy-operations.ts#milkAndBlock` collect path remains the milk authority. The stamp is consumed by `advanceHerdForTick`, so it is consequential but indirect.

**Fix.** Document the seam explicitly in the brief and status tool; do not claim the 18,000,000¢ asset produces saleable milk directly.

**Positive regression.** A Night stamp clears missed sessions and a later collect yields graded milk. **Negative regression.** No collect → no milk lot or cash despite an executed rule.

## Resolved since the prior audit

- **RM-01 (formerly High, no `set_milking` rule authority) — RESOLVED:** `state/advanced-systems-state.ts#AUTOMATION_RULE_KINDS` admits `set_milking`; `set_automation` validates it and `runNightAutomations:522-530` routes it to the robotic-milker asset.
- **RM-03 (`applied` counts no-ops) — RESOLVED:** `automation.ts:624,668` now uses `applied: outcome.didWork`.
- **RM-04 / RM-05 (doc citations) — RESOLVED:** `automation-profiles.ts` owns the profile; asset helpers have live callers in `operations.ts#get_automation_status` and `observe-views.ts`.
- **A-F1/A-F2/A-F3 — RESOLVED:** `generatedKwh` schema entry, `service_automation` enabling tool and live `sellAutomationAsset` handler are all current.

## Verified as current (not findings)

Purchase gates, dairy-head scale filter, 6 kW power gate, condition wear/service, Night rule execution and the dairy-parlor capacity use of `assetForRule` are live at source.
