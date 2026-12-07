# Stage 9-11: observation, failure modes, profit and repeatability

## Stage 9 - Observation and alerts

**Verdict: partial.**

| Surface | Verdict | Evidence |
|---|---|---|
| `scout_field` persists observation | pass | Bounded, same-day-unique entry with focus, pressure, uncertainty and treatment (`field-work.ts:884-936`). **source-verified** |
| Focus preserved in threshold alert | fail | `pestObservationAlerts` ignores the entry `focus` and passes the same scalar as weeds/insects/disease (`pests.ts:665-677`). On corn, `profileForCropState` returns `corn_rootworm` first on a tie, so a weed observation can raise a corn rootworm alert. **source-verified** |
| Next enabling tool disclosed | pass | Alert message names `scout_field then spray_field` and `enablingTool: 'spray_field'` (`pests.ts:690-696`). **source-verified** |
| Weed ladder published | pass | `weedLadder` with per-tool cost/labour/chemical in the scout result (`field-work.ts:977-990`). **source-verified** |

## Stage 10 - Failure modes and recovery

**Verdict: specific, non-destructive codes verified; not runtime-probed.**

| Failure | Code / path | Evidence |
|---|---|---|
| Duplicate treatment | `DUPLICATE_SPRAY` (`field-work.ts:422-442`) | **source-verified** |
| Below threshold | `BELOW_ACTION_THRESHOLD` (`field-work-resistance.ts:196-218`) | **source-verified** |
| No fresh scout | `ENABLING_TOOL_REQUIRED` + `SCOUT_REQUIRED` (`field-work-resistance.ts:165-194`) | **source-verified** |
| Extreme resistance | `RESISTANCE_LIMIT` (`field-work-resistance.ts:256-268`) | **source-verified** |
| Label/PHI/REI/buffer | `LABEL_VIOLATION` (`registry-work-orders.ts:2036-2084`) | **source-verified** |
| Insufficient inventory | `QUEUED` / `INSUFFICIENT_INVENTORY` (`registry-work-orders.ts:1998-2012`) | **source-verified** |
| Mechanical tool mismatch | `HOE_NON_ROW_CROP`, `WEED_TOO_LARGE_FOR_MECHANICAL` (`application-constraints.ts:911-966`) | **source-verified** |
| Insufficient cash | Not produced by `spray_field`; product purchase is a separate path. | **source-verified** |

Each rejection returns the unchanged `state`, so no lot or cash is minted.

## Stage 11 - Profit, invariants and repeatability

**Verdict: not verifiable (runtime); partial economics.**

- Resistance and seedbank persist across seasons (`advanceWeedSeedbank`,
  `fieldMoaResistance`), so a second season starts from real carryover.
- `assertStateInvariants` guards state, but no runtime run was executed to
  prove survival across the year boundary.
- Economic reconciliation cannot be completed from source: the species loss is
  a floor rather than a proportional band, and the 1,800¢ charge depends on
  which profile was settled at Night. One seed cannot establish profitability.
- Runtime behavior (365-day terminal state, invariant survival) was **not
  re-probed**.
