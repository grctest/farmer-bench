# Gate 7 — Recoverable at real cost

| Field | Value |
|---|---|
| Public tool/action | `manage_sprayer clean`, `disposeRinsate`, `calibrate_equipment`, `repair_machine`, lay-up drain |
| Engine symbols | `[[src/farmbench/engine/sprayer-hygiene.ts#cleanSprayer]]` (589), `[[src/farmbench/engine/sprayer-hygiene.ts#disposeRinsate]]` (699), `[[src/farmbench/engine/sprayer-hygiene.ts#drainSprayerForLayUp]]` (654) |
| Ledger | cleanout/rinsate disposal debits via the shared ledger; waste duty |
| Evidence class | source-verified (functions) / partially verified (once-only) |

Assessment: cleanout is a paid action that clears residue mode. Rinsate disposal
is legal-charge based. Whether a second cleanout double-charges or is idempotent
was not fully traced; the hygiene writers are state-keyed but I did not confirm a
once-key on the disposal fee.
