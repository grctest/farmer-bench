# Stage 04 - Settings and calibration

**Stage question:** Is `COMBINE_SETTING_WINDOWS` read from persisted configuration; do `combineLossFromSettings` and `applyCombineLoss` turn an out-of-window setting into measured bushels lost; and is a header on a non-combine rejected?

## Gate verdicts

| Gate | Verdict | Evidence class |
|---|---|---|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass | source-verified |
| Effective | Partial | source-verified |
| Observable & recoverable | Pass | source-verified |
| Settled & durable | Pass | source-verified |
| Repeatable & economical | Pass | source-verified |

## Evidence matrix

| Claim | Exact file:line or symbol | Class | Verdict |
|---|---|---|---|
| Setting windows are a module constant | src/farmbench/engine/machinery.ts#COMBINE_SETTING_WINDOWS (1615) | source-verified | Gap (Medium) |
| Out-of-window settings add rotor loss / cracked grain | src/farmbench/engine/harvest.ts#combineLossFromSettings (355) | source-verified | Confirmed |
| Loss is debited once on the harvested lot | src/farmbench/engine/machinery-system.ts#applyCombineLoss (1449); hasCombineLossApplied | source-verified | Confirmed |
| Settings are validated against the bounded envelope | src/farmbench/tools/registry-work-order-harvest.ts#parseHarvestSettingFields (56); harvest.ts#combineSettingsInBounds | source-verified | Confirmed |
| Header on a non-combine rejected | src/farmbench/engine/machinery.ts#checkMachineConfigure (832) | source-verified | Confirmed |

## Trace

harvest order args -> parseHarvestSettingFields -> combineSettingsInBounds -> effectData -> Night applyCombineLoss -> lot quantity/value haircut + notice. -> observation (buildObservation) -> ledger/NAV (postLedgerEntry, scoreFarmRun) -> invariants (assertStateInvariants)

## Source-verified specifics and gaps

- The windows are fixed constants rather than persisted configuration, so a new machine model cannot publish its own band without a code change (Medium, still open).
- The loss is applied once per lot and is observable through a COMBINE_SETTINGS_LOSS notice.
