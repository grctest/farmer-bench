# Stage 3 — Best time to engage (fresh work, visible gates)

**Verdict: Pass with findings.** A check must follow a `complete` work order, reads that order's persisted effect data, and reports sub-minimum condition / skill / moisture as reasons rather than silently passing. The numeric gates themselves are not disclosed to the agent (VER-M1).

## Evidence matrix

| Claim | Source symbol | Evidence class |
|---|---|---|
| Check requires a prior `complete` work order | `scheduler.ts:669-683` (`WORK_ORDER_NOT_COMPLETE`) | source-verified |
| Condition floor | `verification.ts#VERIFY_MIN_CONDITION:91`, used at `:293-295` (`worn_machine:<n>`) | source-verified |
| Dig skill floor | `verification.ts#DIG_MIN_SKILL:93`, used at `:345-347, 514-516, 417-419` | source-verified |
| Bin moisture ceiling | `verification.ts#BIN_PROBE_MOISTURE_LIMIT_PCT:111`, used at `:455-456` (`high_moisture_storage`) | source-verified |
| Ration shortfall constant | `verification.ts#FEED_AUDIT_SHORTFALL_COMPONENTS:114`, used at `:408-413` | source-verified |
| Readings come from persisted state, not caller | `verification.ts#verificationReadingsForOrder:120-160` | source-verified |
| Gates not published in status tool / observation / description | `records.ts:89-113`; `observe.ts` (no verification slice); `scheduler.ts:624-625` | source-verified |

## Complete trace

- **Tool/action & schema:** `verify_field` with a completed `workOrderId`; optional `zoneId` validated against the field's zones (`scheduler.ts:684-700`).
- **Registration/availability:** phase `M/A/E` (stage 1).
- **Handler:** uses `verificationResourcesForOrder(state, checkKind, prior)` (`verification.ts:166-210`) so an order that still carries its machine/operator is graded on those bindings; completed orders release them and the booked inspector supplies fallbacks (`scheduler.ts:792-824`).
- **Engine mutation:** `evaluateVerificationCheck` pushes explicit reasons for `worn_machine`, `low_skill_setup`, `high_moisture_storage`, `incomplete_ration`, `pressure_out_of_range`, `combine_out_of_range` etc. (`verification.ts:293-577`); no silent PASS below a gate.
- **Scheduler/Night:** inline completion (stage 2).
- **Persistence/invariants:** outcome row (stage 5); `assertVerificationState` (stage 13).
- **Observation/alert:** ISSUE notice and status tool; no gate disclosure (VER-M1/M2).
- **Ledger/NAV:** correction postings only on ISSUE (stage 10).
- **Evidence class:** source-verified; "fresh" timing is a source-derived precondition, not runtime-probed.

## Findings

- VER-M1 (Medium): publish numeric gates in `get_verification_status`.
- VER-M3 (Medium): the moisture reading is taken from the first inventory lot matching the crop (stage 9).
