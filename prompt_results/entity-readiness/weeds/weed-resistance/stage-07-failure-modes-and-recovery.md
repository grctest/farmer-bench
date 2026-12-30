# Stage 7 — Failure modes and recovery

Scope: enumerate an out-of-stage tool, an over-large weed for mechanical control, a
non-row-crop hoe, insufficient cash, a blocked label and a duplicate application; verify each
rejection is specific, non-destructive and recoverable.

## Evidence matrix

| Scenario | Gate / source (file:line) | Code returned | State mutated? | Recovery hint | Evidence class |
|---|---|---|---|---|---|
| Out-of-stage hoe (late canopy) | `registry-work-order-activation.ts:945-963` (`weedPassTimingOutcome.lateCanopy`) | `CANOPY_CLOSED` | no (early return) | use chemistry; plan earlier; `manage_work_windows` | source-verified |
| Hoe row-spacing mismatch | `:931-944` | `ROW_SPACING_MISMATCH` | no | switch implement | source-verified |
| Hoe on non-row crop | `:917-929`; also `weedToolDecision` `application-constraints.ts:944` | `HOE_NON_ROW_CROP` | no | weeder / spray | source-verified |
| Over-large weed for steel | `:981-990` | `WEED_TOO_LARGE_FOR_MECHANICAL` | no | `spray_field` | source-verified |
| Clean field (< 0.1) | `:964-979` | `WEED_PRESSURE_BELOW_THRESHOLD` | no | `scout_field` | source-verified |
| Unknown implement id | `registry-work-orders.ts:771-790` (`resolveOperationSeams`) | `VALIDATION_ERROR` + `ownedImplements` | no | `get_machinery_status` | source-verified |
| Insufficient cash — herbicide spray | `registry-work-orders.ts:2382-2400` (`sprayProfile` + cash + line) | `INSUFFICIENT_FUNDS` | no | `borrow_operating_line` | source-verified |
| Insufficient cash — mechanical weed | no gate found (`registry-work-orders.ts`, `registry-work-order-activation.ts`) | — | charge posts at next tick | none | source-verified (WR-07) |
| Blocked label | `checkApplicationLabel` (`application-constraints.ts`) via `applySprayLabelChecks` | `LABEL_VIOLATION` (+ reason) | no | fix conditions or pick another product | source-verified |
| Over-rate label | `spray_field` invoke `:399-417` (`labelRateExceeded`) | `LABEL_RATE_EXCEEDED` | no | rebook at/below label max | source-verified |
| Duplicate application | `spray_field` invoke `:417-437` (`duplicateSprayForField`, 7-day window) | `DUPLICATE_SPRAY` | no | wait or rotate mode | source-verified |
| No fresh scouting | `sprayThresholdBlock` (`field-work-resistance.ts:161-190`) | `ENABLING_TOOL_REQUIRED` + `SCOUT_REQUIRED` | no | `scout_field` | source-verified |
| Resistance gate | `sprayThresholdBlock` `:253-266` | `RESISTANCE_LIMIT` | no | **scout_field** (wrong; WR-02) | source-verified |
| WEED pass refused mid-season (state moved after activation) | `crop-operations.ts:1846-1860` | notice `WEED_TOO_LARGE_FOR_MECHANICAL` / `HOE_NON_ROW_CROP` | **yes** (seedbank +5%, `sprayDamage` +0.08/0.15) | `spray_field` | source-verified |

## End-to-end trace (rejections)

| Link | Exact source | Evidence class |
|---|---|---|
| Public tools | `start_work_order`, `activate_work_order`, `spray_field` | source-verified |
| Schema | all three return a known code via `toolStatusForCode` (`tools/tool-codes.ts`) | source-verified |
| Registration / availability | gates run inside admitted handlers; phase `M/A/E` | source-verified |
| Handler | `activateOperationWorkOrder` (`registry-work-order-activation.ts:143`) returns `state` unchanged before dispatch; `spray_field.invoke` rejects before `createSprayWorkOrder` | source-verified |
| Scheduler / Night | rejected orders never dispatch; no ledger/Night entry | source-verified |
| Invariants | rejected paths leave state valid; `assertFieldChemicalState` still holds | source-verified |
| Observation / alert | codes surface in the tool result `code` field; completion-side rejections emit notices with `enablingTool` | source-verified |
| Ledger/NAV | no posting on rejection (except the completion-side destructive path, which posts normally on completion) | source-verified |

## Stage verdict

**Partially pass.** Every named failure mode has a specific registered code, and the booking/activation
gates are non-destructive and point to a recovery tool — except: (a) the resistance gate's
enabling tool is a dead end (WR-02), and (b) a mechanical weed order has no insufficient-cash
gate, so a cash-poor farm can complete it and post the charge against negative cash (WR-07).
The completion-side fallback for a mid-pass state change is deliberately destructive (seed
spread + stand damage) and is documented as such.
