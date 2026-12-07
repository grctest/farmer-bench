# Findings and fixes - advanced-reproduction farmer

Ranked. None are runtime-probed.

## AR-01 - Provider schema does not admit the handler's own argument names

- Severity: **High**
- Evidence class: source-verified
- File/symbol: `src/farmbench/tools/registry/advanced-reproduction.ts` (invoke reads `protocolId`/`protocol_id` at line 30 and `donorHerdId`/`recipientHerdId` at lines 57-68); `src/farmbench/tools/input-schema-fallbacks.ts#COMMON_TOOL_ARG_KEYS` (lines 778-...) and `#V4_HANDLER_ARG_KEYS` (lines 534-608).
- Why: the TS fallback key sets contain `donorId`/`donor_id`/`recipientId`/`recipient_id` but not `donorHerdId`/`recipientHerdId`, and contain neither `protocolId` nor `protocol_id`. A closed provider schema built from `fallbackArgKeysFor(name)` therefore cannot express the arguments the handler requires, even though the handler accepts them. (The generated minified JSON table was not inspected in this no-shell audit, so the JSON half is not re-verified; the TS half is.)
- Exact fix: add `protocolId`, `protocol_id`, `donorHerdId`, `donor_herd_id`, `recipientHerdId`, `recipient_herd_id` to `V6_HANDLER_ARG_KEYS` (or a dedicated advanced-reproduction key set merged in `fallbackArgKeysFor`), and add matching alias entries in `TOOL_ARG_ALIASES`.
- Positive regression: `exportToolSchemas` for `schedule_sync_protocol`/`transfer_embryo` lists every argument the handler reads, and a schema-validating caller can book a protocol and transfer an embryo.
- Negative regression: an unknown key is still rejected by `validateToolArgs`; no `additionalProperties: true` regression.

## AR-03 - Embryo-transfer records are written only to the recipient and are unbounded

- Severity: **Medium**
- Evidence class: source-verified
- File/symbol: `src/farmbench/engine/advanced-reproduction.ts#transferEmbryo` (record appended at lines 446-449 only for the recipient); `src/farmbench/engine/state/invariants-extra.ts` (lines 607-625 validate fields, no transfers length cap).
- Why: the stage contract is records on both sides and bounded records. The donor's `advancedReproduction.transfers` never changes, so donor history is invisible, and nothing caps the recipient's transfer list; a long season with repeated transfers grows state without an invariant limit (protocols are capped at 8, transfers are not).
- Exact fix: append the same record to the donor's `transfers` as well, and add a `maxEmbryoTransfers` bound in `FOUNDATION_BOUNDS` enforced in `transferEmbryo` and in `assertExpansionState`.
- Positive regression: one transfer appears in both herds' lists with the same id; exceeding the cap returns `RECORD_CAP_EXCEEDED` without posting cash.
- Negative regression: a failed transfer still records the attempt once per side and does not set `breeding`.

## AR-04 - Embryo transfer ignores recipient age/condition readiness

- Severity: **Medium**
- Evidence class: source-verified
- File/symbol: `src/farmbench/engine/advanced-reproduction.ts#transferEmbryo` (lines 388-393 check only `breeding.status !== 'open'`), versus `#isBreedingReady` used by `scheduleSyncProtocol` (lines 175-177, 97-125).
- Why: a recipient with no `breeding` record passes the open check regardless of age or condition, so a calf or a very thin ewe can be implanted and set to `bred`. Sync booking on the same herd would be refused as `BREEDING_NOT_READY`. The two assisted paths disagree on readiness.
- Exact fix: call `isBreedingReady(recipient)` in `transferEmbryo` before charging, and return `BREEDING_NOT_READY` when it fails.
- Positive regression: an immature or over-thin recipient is refused and no 250,000-cent fee posts; a ready open recipient succeeds.
- Negative regression: a recipient already `bred` still returns `BREEDING_NOT_READY` and no fee.

## AR-02 (residual) - Embryo-transfer forecast row clamps the due day to 365

- Severity: **Low**
- Evidence class: source-verified
- File/symbol: `src/farmbench/engine/advanced-reproduction.ts` (scheduled row `dueDay: Math.min(365, ...)` at lines 459-472, `dueYearIndex: clock.yearIndex`).
- Why: a transfer late in the year projects a parturition row due within the current year instead of after gestation, because `dueDay` is clamped while `dueYearIndex` is not advanced. The row is `forecastOnly`, so the real birth is not lost, but the projection is misleading. The originally cited `aiDay` clamp is no longer present in `scheduleSyncProtocol` (it correctly rolls `aiYearIndex`).
- Exact fix: compute `dueOrdinal = clock.day + gestationDays` and derive `dueYearIndex`/`dueDay` by division, with no clamp.
- Positive regression: a day-300 transfer forecasts a due date in the next year at the correct gestation length.
- Negative regression: the forecast row remains `forecastOnly` and never adds a calf.
