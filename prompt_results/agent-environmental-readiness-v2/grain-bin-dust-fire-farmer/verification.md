# Verification ledger

Method: read the non-test `lat.md` documents, `README.md`, the prompt, and the cited source
files/symbols. Every claim in this folder is source-derived. No app, dispatcher probe, season, or
model provider was run, so runtime behavior is **not re-probed**.

## Claims checked against source

| Claim | Evidence |
|---|---|
| Risk score is bounded and monotone in moisture/temp/hours | `drying.ts#mycotoxinRiskIndex` |
| Risk is the mycotoxin index x humidity | `bin-entry.ts#binDustFireRisk` |
| Hard gate requires O2/crusting/harness/observer | `drying.ts#binEntryAllowed` |
| Caller attestations are ignored and echoed | `bin-entry.ts#resolveBinEntrySafety`, `infrastructure.ts#resolveBinEntryInput` |
| Crusting is lot-derived | `bin-entry.ts#performBinEntry` |
| Oxygen has no writer (always 21) | `storage.ts` (only `standbyObserverId` written) |
| Loss applies only to allowed entries above 60 | `bin-entry.ts#recordBinEntry` |
| Loss posts a ledger entry and smoke grade | `recordBinEntry` |
| No spontaneous dust-fire event | `storage-logistics.ts#SILO_HEATING_EVENT_PROPOSAL` is a proposal; only `performBinEntry` calls the loss |
| Denial records a notice, not an incident | `performBinEntry` denied branch |
| Aeration is priced and lowers moisture | `drying.ts` aeration settlement |
| Wet clock requires both fields | `storage-logistics.ts#advanceWetHoldingClocks` |
| Profit lens is a lot-value patch | `lifecycle-drivers-environmental.ts` (`lotLens`) |

## Not performed (per batch rules)

- `bun test`, `bun run check`, `lat check`, or any full gate chain.
- `farmbench run`/`season`, dispatcher probes, or any live provider call.
- Any edit to source, tests, catalogs, configuration, or `lat.md/`.

## Open questions for a runtime pass

1. In a fixed-seed year, does any lot exceed risk 60 without an entry (expected no from source)?
2. Does the smoke grade actually reduce realised sale revenue, and by how much?
3. How many repeated entries does it take to empty a lot (GBF-06)?
4. Is `wetHoldingLimitHours` always stamped at harvest intake?
