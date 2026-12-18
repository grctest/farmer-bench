# Stage 11 - Failure modes and recovery

**Verdict: Partially functional.** Every purchase/service/sale rejection is
specific, non-destructive and returns the original state; no failed automation
mints inventory or cash. The weak link is recovery from a worn-out camera: the
advisory and the notice map point at `buy_automation`, which refuses, instead
of `service_automation` (SC-06). Alias and validation gaps add friction
(SC-09, SC-10).

Basis: seed `farmbench` · ruleset `realism_v1` · standard opening (10,000,000¢) ·
horizon 365 days / 1,460 ticks · no runtime probe (not re-probed).

## Evidence matrix

| Element | What the source shows | Evidence class |
|---|---|---|
| Tool/schema | Rejections come from `buy_automation`, `service_automation`, `sell_automation`, `set_automation` and the Night advisory; each handler returns `{state, code, data}` with the input state on failure. | source-verified |
| Registration / availability predicate | All tools are unconditional, so a failure is never a phase lock; the dispatcher adds `VALIDATION_ERROR` for undeclared keys and `LIMIT_REACHED` after repeated identical failures. | source-verified |
| Handler | `operations.ts` orders 59.5/76/76.5/77; engine rejections in `automation-assets.ts` and `automation.ts`. | source-verified |
| Engine mutation | Failure branches return before `postLedgerEntry`, before appending assets, before replacing rules. | source-verified |
| Scheduler / Night caller | `executeAutomationAsset` cannot throw on the camera path; a power-gated rule returns a notice only; `useAutomationAsset` returning `undefined` leaves state unchanged. | source-verified |
| Persisted state / invariants | Rejections keep the prior asset list, condition and rule list; the invariant hub still passes. | source-verified |
| Observation | Tool `data` carries the reason, ids and enabling hints; the advisory notice carries free text (no `enablingTool`). | source-verified |
| Ledger / NAV settlement | No posting on failure; no NAV change. | source-verified |
| Exact source symbol | `AutomationResult`, `runNightAutomations`, `serviceAutomationAsset`, `sellAutomationAsset`, `buyAutomationAsset`, `NOTICE_TOOL_BY_CODE` | source-verified |
| Evidence class | All rows source-verified; runtime not re-probed. | source-verified |

## Failure-mode table

| Failure | Code surfaced | Specific? | Non-destructive? | Actionable path | Finding |
|---|---|---|---|---|---|
| Scale not met | `SCALE_NOT_MET` | yes (with minScale/scaleBasis/currentScale) | yes | none needed; unreachable at minScale 0 | - |
| Asset cap | `RECORD_CAP_EXCEEDED` | yes (data carries counts) | yes | sell an asset | - |
| Insufficient cash (buy) | `INSUFFICIENT_FUNDS` | yes | yes | earn/borrow; no enablingTool in data for buy | - |
| Duplicate purchase | `PRECONDITION_FAILED` + `reason: ALREADY_INSTALLED` + `enablingTool: get_automation_status` | yes | yes | status → service or sell | SC-05 (a second *linked* camera slips through) |
| Unknown kind | `UNKNOWN_PRODUCT` | yes (`kind`) | yes | get_automation_status profiles | - |
| Unbound rule | Night `no_execution_seam` + `AUTOMATION_RULE_ADVISORY` | yes | yes (notice only) | buy/bind; no enabling tool field | SC-06 |
| No power | `POWER_UNAVAILABLE` notice per rule/asset | yes | yes | refuel/buy generator | - |
| Worn-out condition | Advisory "Buy and service ... with buy_automation"; asset pass `no_enabled_rule` | **no** | yes | **wrong**: buy refuses; service is correct | **SC-06** |
| Service at 100% | `PRECONDITION_FAILED` + `reason: NO_REPAIR_NEEDED` | yes | yes | none needed | - |
| Service without cash | `INSUFFICIENT_FUNDS` | yes | yes | earn/borrow | - |
| Service unknown id | `UNKNOWN_ID` | yes | yes | get_automation_status | - |
| Sale at 0 condition | `PRECONDITION_FAILED` | yes (reason UNKNOWN_ASSET if absent) | yes | service then sell | - |
| Rule asset mismatch | `VALIDATION_ERROR` + `ruleKind` | yes | yes | bind the right rule kind | - |
| Two rules on one asset | `VALIDATION_ERROR` + `conflictingRuleId` | yes | yes | cancel one | - |
| Failed Night execution | `applied: false` + reason | yes | yes | varies | - |

No row mints inventory or cash: every engine rejection returns before its posting, and the Night camera path has no posting at all.

## Stage checks

| Check | Result |
|---|---|
| Each rejection is specific | PASS, except the worn-camera advisory |
| Each rejection is non-destructive | PASS (state returned unchanged; notices only) |
| Each leaves an actionable path | PARTIAL (SC-06) |
| No failed automation mints inventory or cash | PASS |

## Findings

- **SC-06 (Medium):** worn-camera recovery path names a refusing tool.
- **SC-05 (Medium):** duplicate check can be bypassed with distinct linked ids.
- **SC-09 (Low):** `asset_id` alias rejected at the boundary.
- **SC-10 (Low):** unvalidated `linkedId`.
