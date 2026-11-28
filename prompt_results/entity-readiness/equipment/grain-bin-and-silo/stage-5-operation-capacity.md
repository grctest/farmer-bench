# Stage 5 — Operation and capacity

**Entity:** `grain_bin_hopper` / `grain_bin` / `silo` · **Verdict: Functional**

**Persona basis:** seed none executed (runtime not re-probed); ruleset `standard`; opening `standard`; horizon 365 days / 4 phases / 1460 ticks. Evidence **source-verified**.

## Full trace
| Trace element | Source symbol / location | Class |
|---|---|---|
| Public tool / action | `store_grain`, `draw_grain`, `configure_bin` | source-verified |
| Handler | `registry/storage.ts:679,1197` (capacity), fill/draw handlers | source-verified |
| Engine mutation | `storage-logistics.ts#storageCapacityAvailable:371`, `#advanceWetHoldingClocks:405`, `#grainQualityDecayBu:557`, `#binMixingSpoilageShare:776` | source-verified |
| Night consumer | `market-system.ts:302,386` | source-verified |
| Invariant / ledger | `tick.ts:103`; `ledger.ts:141` | source-verified |

## Evidence matrix
| Claim | Symbol / line | Class | Gate | Result |
|---|---|---|---|---|
| Fill/draw integer bushels conserved | `registry/storage.ts` + `assertStateInvariants` | source-verified | Settled | PASS |
| Wet holding countdown starts | `storage-logistics.ts:405`; `market-system.ts:302` | source-verified | Executed | PASS |
| Night shrink removes right bushels | `storage-logistics.ts:557`; `market-system.ts:386` | source-verified | Effective | PASS |
| Two-point mixing limit triggers share | `storage-logistics.ts:776`; `drying.ts:302` | source-verified | Effective | PASS |
| Overfill leaves state unchanged | `registry/storage.ts:679` capacity gate | source-verified | Recoverable | PASS |

**Gates:** all PASS.

**Findings:** none.

**Scope:** no source/test/catalog/config/`lat.md/` file modified; no sibling folder touched.
