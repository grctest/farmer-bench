# Findings and fixes — robotic_milker

Severity-ranked, source-verified findings. `runtime-probed` evidence is absent by operator constraint. Every finding names an exact file/symbol fix and a positive and negative regression scenario.

## F1 — High: Advertised labour saving is never simulated

**Evidence and class (source-verified).** `automation-assets.ts#AutomationAssetProfile.hoursSavedPerDay` and `#labourHoursStillRequiredPerDay` are published in `AUTOMATION_ASSET_PROFILES` and returned by `get_automation_status`, but grep finds **no engine consumer**; the only use of `labourHoursStillRequiredPerDay` is a notice string at `automation.ts:515`. `capacityResourcesForState` does not read them.

**Exact fix.** Wire `hoursSavedPerDay` / `labourHoursStillRequiredPerDay` into `scheduler/capacity.ts#capacityResourcesForState` (or an explicit labour-upkeep Night charge) for each installed asset, with one authoritative consumer; keep the profile fields as the single source.

**Regression — positive.** Buy this asset on a staffed farm: available crew slots or booked labour hours change by the published hours saved less still-required hours, once per asset per day.

**Regression — negative.** No asset installed: capacity and labour postings are bit-identical to a run with the profile fields deleted.

## F2 — High: `set_milking` rule kind is unreachable through `set_automation` (robotic milker)

**Evidence and class (source-verified).** `automation-assets.ts:76` declares `ruleKind: 'set_milking'` for `robotic_milker`, but `advanced-systems-state.ts# AUTOMATION_RULE_KINDS` (362-368) contains only `irrigation_timer`, `frost_heater`, `auto_feeder`, `security`, `overnight_work_continuation`. `operations.ts#set_automation` (313) rejects anything else with `VALIDATION_ERROR`; `invariants-advanced-systems.ts:180` rejects persisted unknown kinds. `set_milking` exists only as the livestock husbandry tool `registry-livestock-husbandry.ts:1660`.

**Exact fix.** Either add `set_milking` to `AUTOMATION_RULE_KINDS` and handle it in `runNightAutomations`, or change `AUTOMATION_ASSET_PROFILES.robotic_milker.ruleKind` to a real scheduled kind and update the prompt/docs; do not leave a profile that names an unschedulable rule.

**Regression — positive.** `set_automation` with `ruleType: 'set_milking'` is accepted or the tool explicitly reports the robot via a different named rule, and the rule reaches `runNightAutomations`.

**Regression — negative.** `set_automation` with the current `set_milking` returns `VALIDATION_ERROR` with `allowed`, cash/ledger/rules unchanged — the current behavior, now disclosed instead of advertised.

## F3 — High: Advisory rule is dead as a scheduler, while a rule-independent loop executes assets

**Evidence and class (source-verified).** `automation.ts#runNightAutomations` (465-481) emits `no_execution_seam` + `AUTOMATION_RULE_ADVISORY` and mutates nothing when `assetForRule` finds no asset; but (522-550) a separate continuous loop executes **every** serviced, powered asset each night whether or not any rule exists. `overnight_work_continuation` is shared by three kinds and `security` by two, so `assetForRule` also returns only the first match. The rule layer therefore does not control which asset runs.

**Exact fix.** Make the continuous loop conditional on an enabled rule bound to the specific asset id (add `assetId` to `AutomationRuleState`, validate uniqueness), or rename/document the rule layer as advisory-only intent and remove the claim that a rule is required for execution.

**Regression — positive.** An enabled rule naming this asset id causes exactly that asset to execute once; disabling the rule stops its nightly effect.

**Regression — negative.** No rule and an unbound rule both leave the asset idle (apart from a `no_execution_seam` notice); no other asset executes in its place.

## F10 — Medium: Milker effect is a stamp, not a milk lot

**Evidence and class (source-verified).** `automation-effects.ts#autoMilking` (215-247) sets `missedMilkings:0`, `lastMilkDay`, `lastMilkYear` and emits `AUTOMATION_MILKING_DONE`; grep confirms no inventory lot is created. Milk is produced by the gated `collect` path (`registry-livestock.ts:909-920` parlor/robot prerequisite, 1450-1472 stamps, `registry-livestock-sales.ts:1006` recency).

**Exact fix.** Keep the stamp-only effect but make `get_automation_status` / the effect note state explicitly that milk requires the separate `collect` action with withdrawal/SCC/tank gates; do not advertise direct milk creation.

**Regression — positive.** Robot installed: `missedMilkings` stays 0 and a subsequent `collect` produces a graded milk lot with the normal gates.

**Regression — negative.** No robot: the parlor gate still applies and `collect` returns `PREREQUISITE` when no parlor exists.

## F4 — Medium: Published condition/reserve helpers are test-only; advisory notice has no enabling tool

**Evidence and class (source-verified).** `automation-assets.ts#automationServiceObservation` (426) and `#automationAssetConditionAlerts` (479) are called only by `tests/unit/w3-power.test.ts`; `power-system.ts#lowGeneratorReserveAlert` (523) likewise. `observe.ts#buildObservation` publishes only a camera-only `security` summary (133-155, worn threshold hardcoded 20). `observe-alerts.ts#NOTICE_TOOL_BY_CODE` maps `AUTOMATION_EXECUTED` but not `AUTOMATION_RULE_ADVISORY` or any effect notice code, so `noticeEnablingTool` (2083) returns undefined. `operations.ts:829,831` hardcodes service threshold 10 instead of `AUTOMATION_SERVICE_DUE_CONDITION_PCT`.

**Exact fix.** Call the three helpers from `observe-views.ts#buildObservationTail` / `observe-alerts.ts`, add their codes to `NOTICE_TOOL_BY_CODE` with `get_automation_status`/`service_automation`/`refuel_generator`, and replace the literal 10 with the published constant.

**Regression — positive.** An asset at 10% condition produces an `AUTOMATION_SERVICE_DUE` alert with `enablingTool: service_automation`; a generator below a two-night reserve produces `GENERATOR_LOW_RESERVE` with `refuel_generator`.

**Regression — negative.** No assets and no power seam: observation contains no automation/generator alerts and no phantom enabling tool.

## F5 — Medium: `AUTOMATION_POWER_KW` duplicates profile power; service threshold duplicated

**Evidence and class (source-verified).** `power-system.ts#AUTOMATION_POWER_KW` (102-112) is a second literal copy of `AUTOMATION_ASSET_PROFILES[].powerKw` (`automation-assets.ts:53-157`), consumed by `installedAutomationLoadKw` (115), while `automationLoadKw` (313) uses the profile table. `operations.ts:829,831` hardcodes `10` instead of `AUTOMATION_SERVICE_DUE_CONDITION_PCT`. Currently consistent but drift-prone.

**Exact fix.** Derive `installedAutomationLoadKw` from `AUTOMATION_ASSET_PROFILES[asset.kind]?.powerKw` and delete the mirrored constant; import `AUTOMATION_SERVICE_DUE_CONDITION_PCT` in the status handler.

**Regression — positive.** Changing one profile `powerKw` changes `get_automation_status.totalLoadKw`, backup gate and observation view together.

**Regression — negative.** With no assets installed, both load functions return 0 and the status tool reports zero load.

## F6 — Medium: Annual maintenance is booked only on an explicit service call

**Evidence and class (source-verified).** `serviceAutomationAsset` (`automation-assets.ts:357-398`) is the **only** consumer of `annualMaintenanceCents`; grep finds no time-based annual charge. A purchased asset that is never serviced pays no service cost, while `useAutomationAsset` (281) keeps wearing it and `assetForRule` stops returning it at condition 0.

**Exact fix.** Add a year-boundary Night charge per installed asset using `annualMaintenanceCents` from the profile, with a single ledger posting and a dated idempotency stamp; keep `service_automation` as a repair action rather than the sole billing event.

**Regression — positive.** On the first night of year 1 each installed asset posts exactly its profile maintenance once and `finance.cashCents` matches the ledger.

**Regression — negative.** No installed assets (or a second call in the same year) posts no maintenance entry and leaves cash unchanged.

## F7 — Medium: Scale gate counts all heads/acres, not the enterprise the asset serves

**Evidence and class (source-verified).** `automation-assets.ts#scaleFor` (192-199) sums `herd.head` over every livestock species and `field.acres` over every field. A 40-head beef herd can buy `robotic_milker`, a 200-head non-layer herd can buy `egg_collector`, and 40 dryland acres can buy `irrigation_controller`, although the effects target only dairy/layer herds or pivots.

**Exact fix.** Parameterize `scaleFor` with the asset's target species/pivot predicate (or add a `scaleFilter` to `AutomationAssetProfile`) and apply it in `buyAutomationAsset` before the `SCALE_NOT_MET` check.

**Regression — positive.** A 40-head dairy herd buys the milker; a 40-head beef-only herd is refused with `SCALE_NOT_MET` and no ledger entry.

**Regression — negative.** Below-minimum scale in the target enterprise returns `SCALE_NOT_MET` with cash, ledger and asset list unchanged.

## F8 — Low: Duplicate purchase is not a guarded rejection

**Evidence and class (source-verified).** `buyAutomationAsset` (207-274) mints `AUTO-ASSET-<assets.length+1>` and only caps total count at `MAX_AUTOMATION_ASSETS = 20`; a second identical purchase succeeds (and a second `generator_auto_transfer` calls `installGenerator` again). No `DUPLICATE` code exists. A second camera adds no deterrence because `installedSecurityCameras` is a boolean presence test.

**Exact fix.** Add a per-kind (or per-linked-id) duplicate guard with a specific `ALREADY_INSTALLED` code before cash/ledger postings, or explicitly allow multiples and document additive generator capacity.

**Regression — positive.** Rebuying the same kind returns `ALREADY_INSTALLED` with unchanged cash, ledger and assets; a different kind still succeeds.

**Regression — negative.** First purchase still succeeds and posts once; cap rejection remains specific at 20 assets.

## F9 — Low: Prompt effect-rate claims are not literal source constants

**Evidence and class (source-verified).** For `grain_dryer_controller` the prompt states `0.5%/night` and `1¢/bu-point`; source has `AUTO_DRYER_TARGET_MOISTURE_PCT = 15` plus `planDryerBatch`/`dryerBatchFuelGallons` and `fuelDeliveryCostCents` (`automation-effects.ts:382-503`, `drying.ts:52/59/68`). For `robotic_milker` the 'real milking effect' is only `missedMilkings: 0`/`lastMilkDay` (`automation-effects.ts:215-247`). These are audit-spec drift, not hidden behavior.

**Exact fix.** Update the prompt/checklist wording to the actual single-source constants and name the stamp-only nature of milking; do not add new engine constants to satisfy stale prose.

**Regression — positive.** An audit citing `AUTO_DRYER_TARGET_MOISTURE_PCT` and `fuelDeliveryCostCents` matches current code; a wet lot dries within `MAX_DRYER_BUSHELS_PER_CALL` and posts energy from the delivered-fuel authority.

**Regression — negative.** No wet lots: no effect notes and no ledger entry; no dry-air constant is invented.
