# Stage 7 — Failure modes and recovery

**Result: partially functional.** All enumerated failures are specific and
non-destructive (source-verified), but the high-resistance rejection names the
wrong enabling tool (WR-05), so its recovery path is not discoverable.

## Evidence matrix

| Failure mode | Rejection code / location | Non-destructive / recovery | Evidence class |
|---|---|---|---|
| Out-of-stage tool (clean field, no pressure) | `WEED_PRESSURE_BELOW_THRESHOLD` — `registry-work-order-activation.ts:892–905` from `MIN_WEED_SEEDBANK_FOR_PASS = 0.1` | returns `{state, code, data}` unchanged; `enablingTool: 'scout_field'`, retry after pressure rises | source-verified |
| Over-large weed for mechanical control | `WEED_TOO_LARGE_FOR_MECHANICAL` — activation `:906–919`; also `weedToolDecision` at `application-constraints.ts:932–940` and completion notice `crop-operations.ts:1751–1762` | proposal refused before commit; reason says spray required | source-verified |
| Non-row-crop hoe | `HOE_NON_ROW_CROP` — activation `:844–855` (`isRowCrop`) and `weedToolDecision:924–931` | state returned unchanged; reason names row geometry | source-verified |
| Narrow rows / closed canopy | `ROW_SPACING_MISMATCH` (`:860–871`), `CANOPY_CLOSED` (`:877–889`) | explicit, non-destructive | source-verified |
| Insufficient cash / capacity | cash and resource gates in dispatcher/work-order creation (`createOperationWorkOrder`, `availableToolsForState`, capacity catalog); `INSUFFICIENT_CASH` family | proposal/activation refused without state write | source-verified |
| Blocked label | `applySprayLabelChecks` / `checkZoneSprayBlocks`, `tool/work-order-label-checks.ts`; `CROP_UNLABELED`, `PHI`, `REI`, `PLANT_BACK`, `BUFFER` | violation posted or booking refused with enabling tool | source-verified |
| Duplicate application | `DUPLICATE_SPRAY` — `application-constraints.ts:1138/1172`, handled in `field-work.ts:451`; window `DUPLICATE_SPRAY_WINDOW_DAYS = 7` | same-product pass within window refused; state unchanged | source-verified |
| Same-mode resistance at gate | `RESISTANCE_LIMIT` — `field-work-resistance.ts:256–267` | state returned unchanged; **recovery hint wrong** (`scout_field`) | source-verified (WR-05) |
| Missing/stale scouting | `ENABLING_TOOL_REQUIRED` + `SCOUT_REQUIRED` — `field-work-resistance.ts:165–193` | specific tag and enabling tool; retry after `scout_field` | source-verified |
| Rejected mechanical pass at completion | stand damage + seedbank spread + notice (`crop-operations.ts:1795–1813`); **no** ledger cost mint | non-destructive to ledger; yield consequence is the penalty | source-verified |
| Bad inputs to helpers | `RangeError` for finite/bounded inputs (`resistanceFactorAfterSpray:1793–1798`, `weedToolDecision` stage via `weedStageFromSeedbank:884–886`) | classified as `VALIDATION_ERROR` by `classifyToolError`, not `HARNESS_ERROR` | source-verified |

## Complete trace

- **Exposed / reachable:** `start_work_order` and `activate_work_order`
  (`scheduler` domain, `M/A/E`) create and bind the weed work order;
  `spray_field` creates the chemical route; `scout_field` unlocks the scouting
  prerequisite.
- **Handler → engine mutation:** every failure path returns the original
  `state` with a `code` and `data` (`StepResult` in
  `registry-work-orders.ts`); the dispatcher commits nothing on a rejection.
  Dispatcher validation/normalization (`dispatcher.ts:1361–1362`) and the
  three-strike identical-failing-call lock classify agent errors separately
  from harness faults (`session.harnessErrors`, dispatcher.ts:1079).
- **Scheduler / Night:** only activated, qualified orders reach
  `scheduler/index.ts#runScheduler` completion; the agronomy settlement then
  charges completed, untagged orders once (`weedCompletionCharges`).
- **Persisted state / invariants:** no state write on rejection;
  `assertFieldChemicalState` bounds persisted chemical state after every tick.
- **Observation / alert:** notices such as `NOTICE-WEED-REJECTED-<id>`,
  `NOTICE-WEED-RESISTANCE-<id>`, `WEED_PASS_INJURY` carry `enablingTool` and
  stable ids (`crop-operations.ts:1713–1794`).
- **Ledger / NAV:** rejected passes post no charge; accepted passes post exactly
  one tagged `crop_protection`/`cash` posting per order id.
- **Repeatable:** guard paths fail safely; a corrected retry succeeds because
  no partial state was committed.

## Finding

**WR-05 (Medium)** — the `RESISTANCE_LIMIT` and `WEED_RESISTANCE_LIMIT`
rejections publish `enablingTool: 'scout_field'`, which only re-reads state and
cannot reduce resistance. A specific, non-destructive rejection exists, but the
agent is not told the actionable recovery (a mechanical `weed` work order that
erodes the factor by `0.1` per pass; a fresh MoA cannot clear the peak). See
`findings-and-fixes.md`.
