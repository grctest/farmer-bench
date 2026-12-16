# Findings and fixes - custom-hire operator

Config: seed 1 (no run), `realism_v1`, `standard`, 365 days.

## F26-03 - High - Caller-declared job outcome settles revenue, standing and field work

- **Evidence (SV):** `src/farmbench/engine/custom-job-market.ts#acceptCustomJob` reads caller `completed` (boolean) and `daysLate` (number) from the tool handler in `src/farmbench/tools/registry/market-channels.ts` (`accept_custom_job`, lines 1406-1425). `completedCleanly = completed && daysLate === 0` then (a) sets the standing hit to zero, (b) calls `customJobFieldEffect`, which books contractor capacity, appends work order `CJ-<offerId>` and calls `src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion` immediately, and (c) settles the revenue. No persisted work order or completion day is consulted before any of this.
- **Impact:** one call with `completed: true, daysLate: 0` obtains full revenue, positive standing and a completed field operation without a machine, fuel, operator or elapsed time. This is economically exploitable and bypasses the scheduler.
- **Fix:** derive `completed`/`daysLate` from the persisted `CJ-` work order (status and completion day versus `offer.deadlineDay`); echo caller values as ignored. Create the work order as a proposal and let the scheduler bind resources, settling revenue on completion (or hold revenue until then).
- **Positive regression:** accept a job with no machine; expect a proposed `CJ-` order and no cash; after the order completes on time, expect revenue once and a standing gain.
- **Negative regression:** accept a job, complete it late; expect the late liability and a standing hit, never full clean-completion revenue.

## F26-02 - Low - `quote_custom_job`/`accept_custom_job` have no hand-written schema or fallback entry

- **Evidence (SV):** no entry in `src/farmbench/tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME`; the handlers read `offerId`/`offer_id`/`id`, `hours`, `completed`, `daysLate` (`market-channels.ts:1390-1425`). Only `id` is in `COMMON_TOOL_ARG_KEYS`.
- **Impact:** a native tool-caller cannot express `hours`, `completed` or `daysLate` by their canonical names; it must rely on common aliases or text mode.
- **Fix:** add a per-tool fallback entry listing the exact handler keys (or a hand-written closed schema), and pin it in `tests/unit/tool-schema-parity.test.ts`.
- **Positive regression:** exported schema for `accept_custom_job` includes `offerId`, `hours`, `completed`, `daysLate`.
- **Negative regression:** an undeclared key is rejected rather than silently ignored.

## F26-04 - Medium - Revenue settles before field capacity is known

- **Evidence (SV):** in `acceptCustomJob`, if `bookContractor` fails, `customJobFieldEffect` returns `workOrderId: null` and the call still settles `netCents`. The result reports no reason field other than `contractorCapacityPct`.
- **Impact:** the agent is paid for work that was never executed; the shortfall is only implied.
- **Fix:** return the booking refusal code and `enablingAction` (next week with capacity) in the result data, and either defer settlement or price the unexecuted work.
- **Positive regression:** when capacity is unavailable the result carries `CONTRACTOR_UNAVAILABLE` and no clean-completion standing gain.
- **Negative regression:** with capacity available the same call books the order and settles once.
