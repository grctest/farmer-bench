# Stage 11 — Failure modes and recovery

**Verdict: Partially functional.** Every listed failure is specific and non-destructive (the state object is returned unchanged), and no failed automation mints cash or inventory. Two recovery hints are wrong or missing: a worn-out robot points at `buy_machine` (RM-09), and funds/cap rejections carry no enabling tool (RM-18).

## Enumerated failures

| Failure | Code and payload | State effect | Recovery path |
|---|---|---|---|
| Scale not met | `SCALE_NOT_MET` + `kind`, `minScale`, `scaleBasis`, `currentScale`, `capitalCents`, `annualMaintenanceCents`, `powerKw` | none (original state) | acquire 40+ dairy head (`buy_livestock`), then retry |
| Record cap | `RECORD_CAP_EXCEEDED` | none | sell an asset with `sell_automation` (not hinted — RM-18) |
| Insufficient cash | `INSUFFICIENT_FUNDS` + capital | none | financing/season revenue (not hinted — RM-18) |
| Duplicate purchase | tool maps `ALREADY_INSTALLED` → `PRECONDITION_FAILED` + `enablingTool: get_automation_status` | none | inspect the installed asset instead of re-buying |
| Unknown kind | `UNKNOWN_PRODUCT` | none | use `AUTOMATION_ASSET_KINDS` |
| Unbound/advisory rule | Night `no_execution_seam` + `AUTOMATION_RULE_ADVISORY` notice | notice only | buy/service the asset; bind with `assetId` (schema gap RM-06) or `herdId` |
| No power | Night `power_unavailable` + `POWER_UNAVAILABLE` notice (prose hint only) | notice only; no wear | `refuel_generator`, repair/install generator, `buy_automation`, wait for grid |
| Worn out | condition 0; Night cannot execute; collect gate drops to the parlor requirement | persisted condition 0 | `service_automation` (the collect rejection instead says `buy_machine` — RM-09) |
| Failed Night execution | `applied: false` with a reason; no state change beyond the notice | none | read the reason; most name the tool in prose |
| Duplicate rule binding | `VALIDATION_ERROR` + `assetId`, `conflictingRuleId` | none | cancel or rename the other rule |
| Rule/asset kind mismatch | `VALIDATION_ERROR` + `assetId`, `kind`, `ruleKind` | none | bind the correct asset kind |
| Unknown asset in rule | `UNKNOWN_ID` + `assetId` | none | `get_automation_status` |
| Service with no damage | `PRECONDITION_FAILED` + `reason: NO_REPAIR_NEEDED`, `conditionPct`, `annualMaintenanceCents` | none | none needed |
| Service without cash | `INSUFFICIENT_FUNDS` | none | raise cash; retry |
| Sale at zero condition | `PRECONDITION_FAILED` | none | service, then sell |
| Grid outage already reported | `PRECONDITION_FAILED` + `reason: ALREADY_OUT`, cause and remaining days | none | `extend=true` is advertised but rejected at the boundary (RM-13) |

No milker failure path posts cash or mints inventory: `autoMilking` never touches inventory or the ledger, and the purchase/service rejections return before their ledger calls.

## RM-09: worn-out robot gives the wrong enabling tool

`registry-livestock.ts` collect:

```
const hasRobot = assetForRule(state, 'set_milking', herd.id) !== undefined;
if (parlor === undefined && !hasRobot) {
  return { code: 'PREREQUISITE', data: { prerequisite: 'milking_parlor', enablingTool: 'buy_machine' } };
}
```

`assetForRule`/`assetsForRuleKind` filter `conditionPct > 0`, so a worn-out robot makes `hasRobot` false and the rejection tells the agent to buy a 9,000,000¢ parlor instead of servicing the robot for at most 900,000¢. The same branch is what an agent sees when the robot is missing entirely, so the code cannot distinguish “never bought” from “worn out”. The recovery hint should be `service_automation` when a matching but unserviced milker exists.

## Evidence matrix

| Claim | Class | Exact source |
|---|---|---|
| Purchase rejections return the original state | source-verified | `automation-assets.ts#buyAutomationAsset` |
| Service rejections return the original state | source-verified | `automation-assets.ts#serviceAutomationAsset` |
| Worn-out milker fails the collect gate with `buy_machine` | source-verified | `registry-livestock.ts` collect gate; `automation-assets.ts#assetForRule` |
| Milker effect mints no cash or inventory | source-verified | `automation-effects.ts#autoMilking` |
| `extend` is advertised but rejected | source-verified (static evaluation) | `operations.ts#report_grid_outage`; `validateToolArgs` |
| Funds/cap failures carry no enabling tool | source-verified | `operations.ts#buy_automation` failure branch |

## Findings

- **RM-09 (Medium)** — worn-out robot points at `buy_machine`.
- **RM-18 (Low)** — funds/cap rejections lack an enabling tool.
- **RM-13 (Medium)** — `report_grid_outage` extension cannot be expressed.
