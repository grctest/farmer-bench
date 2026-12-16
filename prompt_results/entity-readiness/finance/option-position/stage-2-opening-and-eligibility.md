# Stage 2 — Opening and eligibility (option)

Verdict: **Fully functional**. Evidence class: **source-verified**.

| Gate | Evidence | Result |
|---|---|---|
| Known contract | `UNKNOWN_CONTRACT` with the id | Pass |
| Side/quantity/strike | Side must be `long|short`; `requirePositiveQuantity` (positive safe integer); `validateStrike` within the contract's min/max | Pass |
| Unique id | Supplied id validated (`wellFormedPositionId`) and rejected if taken; auto id `OPT-<year>-<day>-<n>` from a high-water sequence | Pass |
| Cash gate | `INSUFFICIENT_FUNDS` with `requiredCents` and `enablingTool: borrow_operating_line` when premium+margin+fee exceed cash | Pass |
| Posts once | One premium posting and one margin posting (short) at open | Pass |
| Rejected opening posts nothing | Every rejection returns the original `state` | Pass |

Trace: `src/farmbench/tools/registry/advanced-systems.ts#open_option` → `src/farmbench/engine/options.ts#openOptionPosition`. No finding.
