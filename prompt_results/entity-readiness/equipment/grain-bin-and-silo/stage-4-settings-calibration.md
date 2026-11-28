# Stage 4 — Settings and calibration

**Entity:** `grain_bin_hopper` / `grain_bin` / `silo` · **Verdict: Functional**

**Persona basis:** seed none executed (runtime not re-probed); ruleset `standard`; opening `standard`; horizon 365 days / 4 phases / 1460 ticks. Evidence **source-verified**.

## Full trace
| Trace element | Source symbol / location | Class |
|---|---|---|
| Public tool / action | `prepare_bin` / `configure_bin` (sweep/bait/aeration check), 2500¢ / 2 owner hours | source-verified |
| Handler | `registry/storage.ts` prep handler stamps prep day | source-verified |
| Engine mutation | `storage-logistics.ts#BIN_PREP_FRESH_DAYS:251`, `#binPrepSpoilageMultiplier:276` (0.6 prepped / 0.45 baited / 1.0 unprepped) | source-verified |
| Night consumer | `market-system.ts:386` reads prep from persisted day | source-verified |
| Observation / ledger | `observe-views.ts` prep status; `ledger.ts:141` prep cost | source-verified |

## Evidence matrix
| Claim | Symbol / line | Class | Gate | Result |
|---|---|---|---|---|
| 180-day freshness from recorded day | `storage-logistics.ts:251,306,347` | source-verified | Effective | PASS |
| 0.6 / 0.45 / 1.0 consumed at Night | `storage-logistics.ts:276`; `market-system.ts:386` | source-verified | Effective | PASS |
| Rebaiting reachable, resets clock, posts cost | prep handler + `postLedgerEntry` | source-verified | Executed | PASS |
| Meter/equilibrium from persisted state | `drying.ts:642`; `registry/observability.ts:239` | source-verified | Effective | PASS |
| Caller cannot claim prepped when state says otherwise | handler reads state stamp | source-verified | Reachable | PASS |

**Gates:** all PASS.

**Findings:** none.

**Scope:** no source/test/catalog/config/`lat.md/` file modified; no sibling folder touched.
