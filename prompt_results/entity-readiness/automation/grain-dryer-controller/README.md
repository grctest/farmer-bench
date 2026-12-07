# Grain dryer controller (`grain_dryer_controller`) - individual-entity readiness audit

Prompt: `prompts/plan-prompt/automation-06-grain-dryer-controller.md`
Evidence base: **source-only**; no runtime probe (not authorised). Ruleset `realism_v1`, 365-day horizon, no seed simulated.

## Overall verdict

**Fully functional technically; economic result not established.**

- Profile: 900,000c capital, 70,000c/yr service, 8 kW, 0.5 h/day saved, 0.25 h hands, 60-acre minimum, rule `overnight_work_continuation` (`src/farmbench/engine/automation-profiles.ts`).
- The effect is real, not a notice: `autoGrainDrying` (`src/farmbench/engine/automation-effects.ts`) plans a batch through the drying authority for each wet bushel lot toward the crop's safe-moisture ceiling (fallback `AUTO_DRYER_TARGET_MOISTURE_PCT = 15`), capped by dryer capacity x Night hours and `MAX_DRYER_BUSHELS_PER_CALL`, reduces `moisturePct`, clears the wet clock when dry, and posts the metered fuel cost once (`utilities` debit / `cash` credit). It refuses with `AUTOMATION_NO_DRYER` (no persisted dryer), `AUTOMATION_NO_DRYER_FUEL` (tank short) or `AUTOMATION_NO_CASH` (unaffordable) without mutation.
- Economic result: **not established** (no fixed-seed run; fuel vs grain value not measured).

## Stage matrix

| # | Stage | Verdict | Evidence |
|---|---|---|---|
| 1 | Purchase/scale gate | Fully functional | `buyAutomationAsset`: `SCALE_NOT_MET` (60 acres from real fields), `RECORD_CAP_EXCEEDED`, `INSUFFICIENT_FUNDS`, `AUTO-ASSET-<n>`, single equipment/cash posting, no mutation on failure (`automation-assets.ts`) |
| 2 | Rule binding | Fully functional | `overnight_work_continuation` is a rule kind; `assetForRule` binds the controller; unbound -> advisory + `buy_automation` (`automation.ts`) |
| 3 | Night execution / advisory trap | Fully functional | advisory and `power_unavailable` paths change no state and log `applied:false` with a reason |
| 4 | Effect | Fully functional | `applyAutomationEffect` -> `autoGrainDrying`: real moisture reduction, wet-clock clear, metered fuel ledger; refusals are specific and non-destructive |
| 5 | Condition/service | Fully functional | condition -1/night, undefined at 0; service at 70,000c to 100; `AUTOMATION_SERVICE_DUE_CONDITION_PCT = 10` alerts; worn asset stops |
| 6 | Power/load | Fully functional | `automationLoadKw` 8 kW, `automationLoadWithinBackup`, `power_unavailable` |
| 7 | Enterprise interaction | Fully functional | competes with wet-holding/mycotoxin clocks; control Night with no dryer leaves state unchanged (`AUTOMATION_NO_DRYER`) |
| 8 | Observation/alerts | Fully functional | status tool + `observe-views.ts` call the service/condition/reserve helpers (test-only suspicion refuted) |
| 9 | NAV/repeatability | Partially functional | capital posted once in equipment NAV; resale not traced; second season persists condition/rule |
| 10 | Failure modes | Fully functional | each refusal is specific and leaves an actionable path (`manage_storage`, fuel, cash) |
| 11 | Profit/invariants | Not established | 900,000c + 70,000c/yr + 8 kW vs avoided spoilage/mycotoxin loss needs a run |

## Findings

One Medium finding on the fuel-rate fallback - see [findings-and-fixes.md](findings-and-fixes.md).
Method: [verification.md](verification.md).
