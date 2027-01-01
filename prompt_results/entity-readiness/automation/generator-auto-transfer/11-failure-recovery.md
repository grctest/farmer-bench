# 11 — Failure modes and recovery

## Scope verdict

**Fully functional (source-verified)** for specific, non-destructive refusals
and no cash/inventory minting. One Medium recovery-tool message defect F-02
and two Low drift findings remain.

## Failure matrix

| Failure | Code / behaviour | Non-destructive | Recovery path | Evidence |
|---|---|---|---|---|
| Unknown asset kind | `UNKNOWN_PRODUCT` | yes (same state) | `get_automation_status.profiles` | source-verified |
| Auto feeder without herd link | `VALIDATION_ERROR` | yes | supply `linkedId`/`herdId` | source-verified |
| Unknown linked id | `UNKNOWN_ID` | yes | existing field/herd id | source-verified |
| Duplicate generator | `PRECONDITION_FAILED` (reason `ALREADY_INSTALLED`) | yes | `sell_automation` then rebuy, or reuse | source-verified |
| Scale not met | `SCALE_NOT_MET` | yes | `get_automation_status` scale basis | source-verified |
| Asset cap (20) | `RECORD_CAP_EXCEEDED` | yes | `sell_automation` | source-verified |
| Insufficient cash | `INSUFFICIENT_FUNDS` | yes | `borrow_operating_line` | source-verified |
| Rule with unknown kind | `VALIDATION_ERROR` | yes | allowed kinds list | source-verified |
| Rule bound to wrong asset kind | `VALIDATION_ERROR` | yes | match `ruleKind` (`security`) | source-verified |
| Two enabled rules on one asset | `VALIDATION_ERROR` + `conflictingRuleId` | yes | overwrite or cancel | source-verified |
| Rule list cap (400) | `RECORD_CAP_EXCEEDED` | yes | cancel/overwrite | source-verified |
| Unbound rule | execution `no_execution_seam` + `AUTOMATION_RULE_ADVISORY` | yes (notice only) | `set_automation` with `assetId`, `buy_automation`, `service_automation` | source-verified |
| No power | execution `power_unavailable` + `POWER_UNAVAILABLE` | yes | `refuel_generator`/`buy_automation`; **F-02** | source-verified |
| Worn-out switch (0%) | excluded by `assetForRule`; advisory says `service_automation` | yes | `service_automation` | source-verified |
| Service at 100% | `PRECONDITION_FAILED` + `NO_REPAIR_NEEDED` | yes | none required | source-verified |
| Service with no cash | `INSUFFICIENT_FUNDS` | yes | `borrow_operating_line` | source-verified |
| Outage report invalid days / already out | `VALIDATION_ERROR` / `PRECONDITION_FAILED` (`ALREADY_OUT`) | yes | 1..30 days or `extend` | source-verified |
| Refuel tank full | `TANK_FULL` | yes | already full | source-verified |
| Refuel no generator | `UNKNOWN_ID` | yes | `buy_automation` | source-verified |
| Refuel unaffordable | `INSUFFICIENT_FUNDS` | yes | `borrow_operating_line` | source-verified |

## No failed automation mints inventory or cash

- Every `buyAutomationAsset` refusal returns the input state before the ledger
  call; the only successful purchase moves cash out and equipment in.
- Every `service_automation`, `sell_automation`, `set_automation`,
  `report_grid_outage`, `refuel_generator` refusal returns the input state.
- The Night automation effect for this asset returns the same state plus a
  notice; it never mints inventory or cash.
- The only cash *in* path is `sell_automation`, bounded by
  `capitalCents * condition/100` (never more than the purchase price).
- Fuel burn, maintenance and labour upkeep only debit cash.

## Findings

- **F-02 (Medium):** `POWER_UNAVAILABLE` always names `refuel_generator` as the
  enabling tool, even when the actual blocker is a worn-out transfer switch,
  a missing generator, or load exceeding capacity.
- **F-04 (Low):** `linkedId` accepted for farm-wide kinds; can split rule
  resolution.
- **F-05 (Low):** resale credits equipment only at proceeds, stranding book
  value.

**Post-implementation (2026-12-30):** F-02, F-04, and F-05 are implemented and
verified; recovery tools are blocker-derived and resale retires book value.
See `findings-and-fixes.md#Implementation status`.
