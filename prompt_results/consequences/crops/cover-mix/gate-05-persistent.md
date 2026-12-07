# Gate 5 — Persistent

Run identity: seed 1, standard, 730-day horizon. Runtime not re-probed.

| State | Survives | Evidence |
|---|---|---|
| Unterminated stand | `intercrop.terminatedYearIndex` undefined carried; alerts continue | `intercropping.ts:515`, `:443` |
| Weed seedbank | `field.weedSeedbank` persisted | `state/field-state.ts` (`weedSeedbank`) |
| Residue | `field.residueKgHa` persisted | `crop-operations.ts:1449` |
| Service-credit watermark | Field-history row per crop-year blocks re-post | `crop-operations.ts:1432`, `:438` |
| N legacy | Soil pool persisted | `soil.ts` |

The once-per-field-year watermark is the key durability guard and it reads
history, not a caller label. **Verdict: pass (source-verified).**
