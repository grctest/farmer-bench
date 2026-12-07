# Gate 4 — Propagating (`oats`)

Gate verdict: **Pass / Partial**

| Trace | Value |
|---|---|
| Public tool/action and schema | Next planting, companion crop, shared bins |
| Registration / availability | Rotation reads `fieldHistory` (`field-history.ts:644-663`) |
| Handler | `applyPlantCompletion` |
| Engine mutation | Rotation quality/pathogen factor (`agronomy.ts:2031`) |
| Scheduler/Night caller | Agronomy tick |
| Persisted state / invariants | `fieldHistory` (4 seasons), `weedSeedbank` |
| Observation / alert | Rotation warnings |
| Recovery action | Rotate |
| Buyer / disposal gate | n/a |
| Ledger / NAV settlement | Yield factor |
| Source symbol | `field-history.ts#rotationAcceptance`; `crop-quality.ts#rotationPathogenPressure` |
| Evidence class | source-verified |

## Assessment

Rotation memory propagates to the next small grain or rotation crop. The nurse-crop companion seam (`INTERCROP_PROFILES.oats_nurse`, `intercropping.ts:64-70`) is a separate field-level record with its own competition and N credit; it does not mint a second oats grain lot.
