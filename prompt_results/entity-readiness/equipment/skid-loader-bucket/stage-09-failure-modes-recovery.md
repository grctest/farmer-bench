# Stage 9 - Failure modes and recovery

Verdict: **Partial** (source-verified). Every enumerated guard has a specific
code and a non-destructive state return, and each names a recovery tool. The
missing-attachment guard is incomplete because an unowned configured label
satisfies it.

## Evidence matrix

| Failure | Rejection | State effect | Recovery path | Class |
| --- | --- | --- | --- | --- |
| Missing attachment for a scoped job | `IMPLEMENT_INCOMPATIBLE` with `enablingTool: configure_machine` (`machineCapabilityVerdict` requiredAttachmentId branch) | none | `configure_machine` | source-verified |
| Unowned attachment configured as label | accepted: no fleet record is required when `attachmentId` is not passed at activation | label stamped on loader | none needed - this is `EQ-M1` | source-verified |
| Mismatched attachment / sub-task | `WRONG_ATTACHMENT` from `constructAttachmentGate` at configure; `IMPLEMENT_INCOMPATIBLE` for `requiredAttachmentId`/`attachmentKind` mismatch | none | `configure_machine` | source-verified |
| Grounded site/machine | order paused `operator` "machine grounded - service required"; `MACHINE_OUT_OF_SERVICE` at activation | order paused, machine unchanged | `repair_machine`, then resume | source-verified |
| Empty tank | `FUEL_EMPTY` at activation; dry draw pauses "machine refuel - tank dry" | no wear on the dry tick | `refuel` | source-verified |
| Breakdown | `outOfService`, `readyTick`, `partsStatus`, `workshopJobId`; order paused "machine breakdown" | machine out of service, order paused and resumable | `repair_machine` / shop | source-verified |
| Cold-start refusal | `COLD_START_REFUSED` with `enablingTool: refuel` | none | `refuel` with winter diesel | source-verified |
| Lien-blocked sale | `SALE_REQUIRES_LIEN_RELEASE` with `enablingTool: release_lien` (`pay_off_lien` first in the status query) | machine retained; covenant marker recorded | `pay_off_lien` then `release_lien` | source-verified |
| Lease expired | `MACHINE_NOT_DELIVERED` reason `lease_expired`, `enablingTool: buy_machine` | none | buy or return | source-verified |
| Laid-up | `MACHINE_LAY_UP` with `enablingTool: unlay_machine` | none | `unlay_machine` | source-verified |

## Trace

Each guard is inside `src/farmbench/engine/scheduler/machine-capability.ts`,
`src/farmbench/tools/registry-work-order-activation.ts`,
`src/farmbench/tools/registry/machinery-configure.ts`,
`src/farmbench/tools/registry/machinery.ts` or `machinery-repair.ts`. Rejections
return `{ state, code, data }` with the original state (or a paused-order state),
and `src/farmbench/runner/dispatcher.ts` runs
`src/farmbench/engine/state/invariants.ts#assertStateInvariants` on the
post-invoke state, so a half-applied mutation would fail closed.

## Gaps

- Missing-attachment recovery is not fail-closed when the attachment is only a
  configured label (`EQ-M1`).
- No guard requires the bound machine itself to be construct-capable
  (`EQ-H2`), so "wrong machine" is not a rejection at all.
