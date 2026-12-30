# 11. Failure modes and recovery

## Scope

Enumerate every refusal/failure path for `auto_scraper`, confirm specificity,
non-destructive behaviour and an actionable path, and confirm no failure mints
cash or inventory.

## Source trace

| Scenario | Path | Code | State effect | Actionable next step |
|---|---|---|---|---|
| Herd below 60 head | `buyAutomationAsset` scale gate | `SCALE_NOT_MET` | original state returned | response carries `minScale`, `scaleBasis`, `currentScale`; `enablingTool: get_automation_status` |
| 20 assets installed | `buyAutomationAsset` cap | `RECORD_CAP_EXCEEDED` | original state returned | `enablingTool: sell_automation` |
| Cash below 4,000,000¢ | `buyAutomationAsset` cash gate | `INSUFFICIENT_FUNDS` | original state returned | `enablingTool: borrow_operating_line` |
| Duplicate scraper | `buyAutomationAsset` duplicate check | `ALREADY_INSTALLED` (tool: `PRECONDITION_FAILED`) | original state returned | `enablingTool: get_automation_status`; `data.reason` |
| Unknown `linkedId` | `buyAutomationAsset` | `UNKNOWN_ID` | original state returned | generic status read |
| Invalid rule kind/range/id | `set_automation` handler | `VALIDATION_ERROR` / `UNKNOWN_FIELD` / `UNKNOWN_ID` / `RECORD_CAP_EXCEEDED` | original state returned | data names allowed kinds, conflicting rule or cap |
| Asset rule kind mismatch / duplicate enabled binding | `set_automation` handler | `VALIDATION_ERROR` | original state returned | data names `assetId`, `kind`, required `ruleKind` or `conflictingRuleId` |
| No asset / worn-out / ambiguous binding | `runNightAutomations` | `reason: no_execution_seam` + `AUTOMATION_RULE_ADVISORY` | only notices + `lastAutomationNight` | message names `buy_automation`, `service_automation` or `set_automation` + `assetId` |
| No power / insufficient backup | `runNightAutomations` | `reason: power_unavailable` + `POWER_UNAVAILABLE` | only notices + `lastAutomationNight` | message and tool hint name `refuel_generator` / `buy_automation` |
| Worn-out scraper (0%) | `assetForRule` filters condition | `no_execution_seam` + advisory | no effect; condition unchanged | `service_automation` named in the advisory |
| No storage headroom | `autoScraping` no-op | `AUTOMATION_NO_MANURE_STORAGE` | herd pool unchanged | `enablingTool: manage_manure` |
| Failed Night execution | `executeAutomationAsset`/`didWork` | `applied: false` in execution log | effect is a no-op; no wear | log published through `lastAutomationNight`/`get_power_status` |
| Already serviced asset | `serviceAutomationAsset` | `NO_REPAIR_NEEDED` (tool: `PRECONDITION_FAILED`) | original state returned | no charge; returned status |

## Invariants and non-minting checks

- Every purchase refusal returns the exact input `state`; no ledger entry,
  cash change, asset record or id-sequence tick occurs before the final success
  branch.
- `set_automation` refusals return the input `state`; a rule is appended only
  after all checks pass.
- Night advisory/power/no-storage paths do not call `postLedgerEntry`,
  `removeManureFromPool`, `drawManureFromStorage` or any inventory mutation.
- The storage mass ledger preserves
  `filledKg − appliedKg − hauledKg − windrowFeedKg − clampLossKg` equal to the
  facility levels (`assertManureStorageMassConservation`), so a blocked or
  failed scraper cannot create storage mass.
- `assertLeverageState` re-checks the 20-asset cap, composite asset fields and
  date bounds on every tick.

## Judgement

**Pass.** Refusals are specific, non-destructive and name a recovery path; no
failed automation path mints inventory, storage mass or cash. Two residual
friction points are documented elsewhere: the shared default `ruleId` can
overwrite another overnight-continuation rule (AS-M3) and the power hint is
unconditional (AS-L3).

## Validation status

- Evidence class: `source-verified`
- Runtime probe: not performed
- Stage verdict: functional
