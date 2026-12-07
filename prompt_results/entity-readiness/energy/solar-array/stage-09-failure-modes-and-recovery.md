# Stage 9 — Failure modes and recovery

## Stage question

Are the named failure modes specific, non-destructive and recoverable without minting cash: occupied field, 20-site cap, insufficient cash, duplicate settlement, caller-supplied kWh, storm damage, missing enabling tool?

## Gate verdicts

| Gate | Verdict | Evidence class | Note |
|---|---|---|---|
| Exposed | Pass | source-verified | All codes are registered in `tool-codes.ts`. |
| Reachable | Pass | source-verified | Each guard sits on a real handler path. |
| Executed | Pass | source-verified | Guards return before mutation. |
| Effective | Pass | source-verified | State is returned unchanged on rejection. |
| Observable | Pass | source-verified | Codes are specific; most carry `enablingTool`. |
| Settled & durable | Pass | source-verified | No partial posts observed in control flow. |
| Repeatable | Pass | source-verified | Rejections do not consume the year or the site. |

## Evidence matrix

| Failure | Location | Code / recovery | Evidence class | Verdict |
|---|---|---|---|---|
| Field has standing crop | `convertFieldToEnergy` 583-589 | `FIELD_HAS_CROP`, `terminate_crop` | source-verified | Specific, non-destructive. |
| Already energy site | 590-592 | `ALREADY_CONVERTED` | source-verified | Specific. |
| 20-site cap | 593-596 | `RECORD_CAP_EXCEEDED` | source-verified | No enabling tool, but the cap is terminal by design. |
| Insufficient cash | 600-614 | `INSUFFICIENT_FUNDS`, `borrow_operating_line` | source-verified | Recoverable. |
| Duplicate settlement | `settleEnergyContracts` 773-785 | `ALREADY_SETTLED` / `NO_ENERGY_SITES` | source-verified | Pays nothing. |
| Caller-supplied kWh | export handler 107-109; settlement handler ignores extras | echoed in `ignoredArgs` (export) / ignored | source-verified | Cannot influence. |
| Storm damage | `events.ts` 1046-1054 fire damage; `structure-wear-night.ts` 26-31 wear | condition write-down, no cash | source-verified | Non-destructive accounting; capacity factor falls. |
| Missing enabling tool | registry is fully wired; `findTool` resolves every advertised name | source-verified | No dead enabling-tool reference found for these paths. |
| Grid down export | `settlePowerExport` 624 | `GRID_DOWN` → `PRECONDITION_FAILED` at tool | source-verified | **Partial:** bypassed when a generator is usable (EN-SOL-01). |

## Trace

Each rejection: dispatcher → `findTool` → phase check → `availableToolsForSession` → arg validation → handler → engine guard returns `{ok:false, code, data}` with the original `state` → dispatcher `toolStatusForCode` (rejected, not harness error) → failure counter (3 identical failures lock the call for the phase).

## Source-verified specifics and gaps

- All named codes exist in `src/farmbench/tools/tool-codes.ts` (`FIELD_HAS_CROP` 237, `ALREADY_CONVERTED` 159, `ALREADY_SETTLED` 163, `RECORD_CAP_EXCEEDED` 539, `NO_ENERGY_SITES` 293, `GRID_DOWN` 612).
- The grid-down failure is only correct when no usable generator exists (EN-SOL-01).
- No rollback path is needed: every rejection returns before the first ledger post.
