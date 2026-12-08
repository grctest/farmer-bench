# Grain dryer controller (`grain_dryer_controller`) - individual-entity readiness audit

Prompt: `prompts/plan-prompt/automation-06-grain-dryer-controller.md`
Evidence base: **source-only**; no runtime probe (not authorised). Ruleset `realism_v1`, 365-day horizon, no seed simulated.

## Overall verdict

**Original verdict -> enhanced verdict: Fully functional technically; economic result not established -> Partially functional technically; economic result not established.**

Enhancement pass (source-only re-verification): 0 confirmed / 1 corrected / 0 invalidated / 5 new. GD-F01 is corrected to Low (latent unit mismatch, ledger charge unaffected); new findings cover the un-drawn-down dryer fuel tank, missing shrink/grade/heat settlement, the ignored dryer service gate, the shared rule-kind binding collision and a fuel-account classification drift. See [findings-and-fixes.md](findings-and-fixes.md).

- Profile: 900,000c capital, 70,000c/yr service, 8 kW, 0.5 h/day saved, 0.25 h hands, 60-acre minimum, rule `overnight_work_continuation` (`src/farmbench/engine/automation-profiles.ts`).
- The effect is real, not a notice: `autoGrainDrying` (`src/farmbench/engine/automation-effects.ts`) plans a batch through the drying authority for each wet bushel lot toward the crop's safe-moisture ceiling (fallback `AUTO_DRYER_TARGET_MOISTURE_PCT = 15`), capped by dryer capacity x Night hours and `MAX_DRYER_BUSHELS_PER_CALL`, reduces `moisturePct`, clears the wet clock when dry, and posts the metered fuel cost once (`utilities` debit / `cash` credit). It refuses with `AUTOMATION_NO_DRYER` (no persisted dryer), `AUTOMATION_NO_DRYER_FUEL` (tank short) or `AUTOMATION_NO_CASH` (unaffordable) without mutation.
- Economic result: **not established** (no fixed-seed run; fuel vs grain value not measured).

## Stage matrix

| # | Stage | Verdict | Evidence |
|---|---|---|---|
| 1 | Purchase/scale gate | Fully functional | `buyAutomationAsset`: `SCALE_NOT_MET` (60 acres from real fields), `RECORD_CAP_EXCEEDED`, `INSUFFICIENT_FUNDS`, `AUTO-ASSET-<n>`, single equipment/cash posting, no mutation on failure (`automation-assets.ts`) |
| 2 | Rule binding | Fully functional | `overnight_work_continuation` is a rule kind; `assetForRule` binds the controller; unbound -> advisory + `buy_automation` (`automation.ts`) |
| 3 | Night execution / advisory trap | Fully functional | advisory and `power_unavailable` paths change no state and log `applied:false` with a reason |
| 4 | Effect | Partially functional | `applyAutomationEffect` -> `autoGrainDrying`: real moisture reduction, wet-clock clear, metered fuel ledger; refusals are specific and non-destructive. Enhanced: no shrink/value/grade settlement (`automation-effects.ts:526-532` vs `drying.ts:450-499`), no dryer-tank draw-down (`:546-555`) and no dryer service gate (`:433`) - NEW-01..03 |
| 5 | Condition/service | Fully functional | condition -1/night, undefined at 0; service at 70,000c to 100; `AUTOMATION_SERVICE_DUE_CONDITION_PCT = 10` alerts; worn asset stops |
| 6 | Power/load | Fully functional | `automationLoadKw` 8 kW, `automationLoadWithinBackup`, `power_unavailable` |
| 7 | Enterprise interaction | Fully functional | competes with wet-holding/mycotoxin clocks; control Night with no dryer leaves state unchanged (`AUTOMATION_NO_DRYER`) |
| 8 | Observation/alerts | Fully functional | status tool + `observe-views.ts` call the service/condition/reserve helpers (test-only suspicion refuted) |
| 9 | NAV/repeatability | Fully functional | Enhanced: capital valued once in the condition-scaled automation NAV bucket (`scoring.ts:221-231`, `:608`, `:1131`) and resale is now traced via `sell_automation` (`operations.ts:685-696`, `sellAutomationAsset` `automation-assets.ts:505-569`); the earlier "resale not traced" was stale. Second season persists condition/rule |
| 10 | Failure modes | Partially functional | each refusal is specific and leaves an actionable path (`manage_storage`, fuel, cash). Enhanced: the fuel-tank refusal cannot fire after the first fill (NEW-01) and the unbound-rule advisory does not name the binding fix (NEW-04) |
| 11 | Profit/invariants | Not established | 900,000c + 70,000c/yr + 8 kW vs avoided spoilage/mycotoxin loss needs a run |

## Findings

Six findings: GD-F01 (re-graded Medium -> Low, fuel-rate fallback) plus NEW-01..05 (fuel tank not drawn down, missing shrink/grade/heat settlement, dryer service gate ignored, shared rule-kind binding, fuel-account drift) - see [findings-and-fixes.md](findings-and-fixes.md).
Method: [verification.md](verification.md).
