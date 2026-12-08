# Findings and fixes - advanced-reproduction farmer

Ranked. None are runtime-probed.

## [INVALIDATED] AR-01 - Provider schema does not admit the handler's own argument names

- Severity: **High** (original; no longer applies)
- Evidence class: source-verified
- File/symbol: `src/farmbench/tools/registry/advanced-reproduction.ts` (invoke reads `protocolId`/`protocol_id` at line 30 and `donorHerdId`/`recipientHerdId` at lines 57-68); `src/farmbench/tools/input-schema-fallbacks.ts#COMMON_TOOL_ARG_KEYS` (lines 778-...) and `#V4_HANDLER_ARG_KEYS` (lines 534-608).
- Invalidated: `input-schema-fallbacks.ts:253-266` now defines `REPRODUCTION_ID_ARG_KEYS` (`protocolId`, `protocol_id`, `donorHerdId`, `recipientHerdId`, `recipient_id`) and merges it for `schedule_sync_protocol`/`transfer_embryo` through `TOOL_ARG_KEYS_BY_NAME` (287-315), which `fallbackArgKeysFor` (973-992) feeds into `fallbackInputSchema` (`tools/registry.ts:259-273`). `registry-types.ts:325-326` aliases `donorId -> donorHerdId` and `recipientId -> recipientHerdId`, and `V4_HANDLER_ARG_KEYS` includes `donorId`/`donor_id`/`recipientId`/`recipient_id` (567-570). The TS fallback surface therefore admits every argument the handlers read; the generated JSON table is merged with these keys, so it cannot close them out.
- Why: the TS fallback key sets contain `donorId`/`donor_id`/`recipientId`/`recipient_id` but not `donorHerdId`/`recipientHerdId`, and contain neither `protocolId` nor `protocol_id`. A closed provider schema built from `fallbackArgKeysFor(name)` therefore cannot express the arguments the handler requires, even though the handler accepts them. (The generated minified JSON table was not inspected in this no-shell audit, so the JSON half is not re-verified; the TS half is.)
- Exact fix: add `protocolId`, `protocol_id`, `donorHerdId`, `donor_herd_id`, `recipientHerdId`, `recipient_herd_id` to `V6_HANDLER_ARG_KEYS` (or a dedicated advanced-reproduction key set merged in `fallbackArgKeysFor`), and add matching alias entries in `TOOL_ARG_ALIASES`.
- Positive regression: `exportToolSchemas` for `schedule_sync_protocol`/`transfer_embryo` lists every argument the handler reads, and a schema-validating caller can book a protocol and transfer an embryo.
- Negative regression: an unknown key is still rejected by `validateToolArgs`; no `additionalProperties: true` regression.

## AR-03 - Embryo-transfer records are written only to the recipient and are unbounded

- Severity: **Medium**
- Evidence class: source-verified
- File/symbol: `src/farmbench/engine/advanced-reproduction.ts#transferEmbryo` (record appended at lines 446-449 only for the recipient); `src/farmbench/engine/state/invariants-extra.ts` (lines 607-625 validate fields, no transfers length cap).
- Re-verified: `advanced-reproduction.ts:446-449` (recipient-only), `:394-398` (transfer count is read, not capped), `invariants-extra.ts:607-627` (validates each transfer, no length bound), `FOUNDATION_BOUNDS.maxSyncProtocols = 8` with no transfer bound (`foundation-seams.ts:12`) (source-verified).
- Why: the stage contract is records on both sides and bounded records. The donor's `advancedReproduction.transfers` never changes, so donor history is invisible, and nothing caps the recipient's transfer list; a long season with repeated transfers grows state without an invariant limit (protocols are capped at 8, transfers are not).
- Exact fix: append the same record to the donor's `transfers` as well, and add a `maxEmbryoTransfers` bound in `FOUNDATION_BOUNDS` enforced in `transferEmbryo` and in `assertExpansionState`.
- Positive regression: one transfer appears in both herds' lists with the same id; exceeding the cap returns `RECORD_CAP_EXCEEDED` without posting cash.
- Negative regression: a failed transfer still records the attempt once per side and does not set `breeding`.
- Fix assessment: Valid as written. Add a `role: 'donor' | 'recipient'` to the record so the two lists can be told apart, and enforce the same cap in `assertExpansionState`, not only in the handler.

## AR-04 - Embryo transfer ignores recipient age/condition readiness

- Severity: **Medium**
- Evidence class: source-verified
- File/symbol: `src/farmbench/engine/advanced-reproduction.ts#transferEmbryo` (lines 388-393 check only `breeding.status !== 'open'`), versus `#isBreedingReady` used by `scheduleSyncProtocol` (lines 175-177, 97-125).
- Re-verified: `advanced-reproduction.ts:388-393` (recipient open-status only), `:97-125` (`isBreedingReady`), `:175-177` (sync booking uses it) (source-verified).
- Scope note: the donor is never readiness-checked either - `transferEmbryo:371-387` checks species compatibility only - so the same gap exists on both sides of the transfer; the fix should call `isBreedingReady` for the recipient and at least validate donor age/condition.
- Why: a recipient with no `breeding` record passes the open check regardless of age or condition, so a calf or a very thin ewe can be implanted and set to `bred`. Sync booking on the same herd would be refused as `BREEDING_NOT_READY`. The two assisted paths disagree on readiness.
- Exact fix: call `isBreedingReady(recipient)` in `transferEmbryo` before charging, and return `BREEDING_NOT_READY` when it fails.
- Positive regression: an immature or over-thin recipient is refused and no 250,000-cent fee posts; a ready open recipient succeeds.
- Negative regression: a recipient already `bred` still returns `BREEDING_NOT_READY` and no fee.
- Fix assessment: Valid as written for the recipient; extend it to the donor (see scope note).

## AR-02 (residual) - Embryo-transfer forecast row clamps the due day to 365

- Severity: **Low**
- Evidence class: source-verified
- File/symbol: `src/farmbench/engine/advanced-reproduction.ts` (scheduled row `dueDay: Math.min(365, ...)` at lines 459-472, `dueYearIndex: clock.yearIndex`).
- Re-verified: `advanced-reproduction.ts:459-474` (clamped `dueDay`, current `dueYearIndex`, `forecastOnly: true`); `scheduleSyncProtocol:190-200` correctly derives `aiYearIndex`/`aiDay` with no clamp (source-verified). The prompt's "aiDay is clamped" note is stale for the sync path.
- Why: a transfer late in the year projects a parturition row due within the current year instead of after gestation, because `dueDay` is clamped while `dueYearIndex` is not advanced. The row is `forecastOnly`, so the real birth is not lost, but the projection is misleading. The originally cited `aiDay` clamp is no longer present in `scheduleSyncProtocol` (it correctly rolls `aiYearIndex`).
- Exact fix: compute `dueOrdinal = clock.day + gestationDays` and derive `dueYearIndex`/`dueDay` by division, with no clamp.
- Positive regression: a day-300 transfer forecasts a due date in the next year at the correct gestation length.
- Negative regression: the forecast row remains `forecastOnly` and never adds a calf.

## New findings (enhancement pass)

## NEW-01 (Medium) - Completed sync protocols are never pruned, so the lifetime cap permanently blocks a herd

- **Severity:** Medium.
- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/engine/advanced-reproduction.ts#scheduleSyncProtocol`
  (cap check 178-184; append 194-226); `src/farmbench/engine/state/foundation-seams.ts#FOUNDATION_BOUNDS.maxSyncProtocols`
  (line 12); `src/farmbench/engine/state/invariants-extra.ts:607-630`.
- **Why:** the cap counts every protocol, completed or not, and nothing ever
  removes or archives a completed protocol (`protocols` is only appended and
  mapped). After 8 lifetime bookings on one herd, `RECORD_CAP_EXCEEDED` is
  returned forever even though no protocol is pending and the herd is ready.
  The stage-2 matrix already records this as Repeatable: Partial.
- **Fix:** prune completed protocols outside a retention window (or count only
  incomplete/current-year records against the cap) before the cap check; keep a
  bounded archive if history is needed.
- **Positive regression:** after 8 completed protocols a ready herd can book a
  9th.
- **Negative regression:** a herd with one incomplete protocol is still refused
  by the `PRECONDITION_FAILED` guard, and the stored list stays bounded by the
  invariant.

## Enhancement pass summary

| Finding | Disposition |
| --- | --- |
| AR-01 | Invalidated - fallback schema now admits `protocolId`/`donorHerdId`/`recipientHerdId` (`input-schema-fallbacks.ts:253-266,287-315`; `registry-types.ts:325-326`) |
| AR-03 | Confirmed - still true at `advanced-reproduction.ts:446-449`; fix valid, extended |
| AR-04 | Confirmed - still true at `:388-393`; scope note: donor readiness is unchecked too |
| AR-02 (residual) | Confirmed - still true at `:459-474`; the sync `aiDay` clamp no longer exists |
| NEW-01 | New - sync-protocol lifetime cap (Medium) |

Counts after enhancement: Critical 0 · High 0 · Medium 3 · Low 1.

Confirmed 3 · Corrected 0 · Invalidated 1 · New 1.
