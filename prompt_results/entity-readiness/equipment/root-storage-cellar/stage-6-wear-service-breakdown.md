# Stage 6 — Wear, service and breakdown

**Entity:** `ROOT-STORAGE-n` · **Verdict: Mostly functional** (RC-04)

**Persona basis:** seed none executed (runtime not re-probed); ruleset `standard`; opening `standard`; horizon 365 days / 4 phases / 1460 ticks. Evidence **source-verified**.

## Full trace
| Trace element | Source symbol / location | Class |
|---|---|---|
| Public tool / action | structure status, `repair_structure` | source-verified |
| Handler / Night | `infrastructure-assets.ts#applyStructureWeatherDamage:751`; `crop-quality.ts:1005` | source-verified |
| Engine mutation | `infrastructure-assets.ts#failedStorageSpoilageFactor:700` (grain_bin/silo only); structure aging `:822` | source-verified |
| Observation | `observe-alerts.ts` due/failure notices; `observe.ts:2377` | source-verified |
| Invariant / ledger | `tick.ts:103`; `ledger.ts:141` | source-verified |

## Evidence matrix
| Claim | Symbol / line | Class | Gate | Result |
|---|---|---|---|---|
| Structure condition decays with use/weather | `infrastructure-assets.ts:822`; `events.ts:623` | source-verified | Effective | PASS |
| Failed state observable and consequential | `observe-alerts.ts`; `crop-quality.ts:1005` | source-verified | Observable | PARTIAL |
| `failedStorageSpoilageFactor` applies to root lots | helper checks `grain_bin`/`silo` only | source-verified | Effective | FAIL (RC-04) |
| Repair cannot be claimed twice | repair handler stamp guard | source-verified | Recoverable | PASS |

**Gates:** Exposed/Reachable/Executed PASS · Effective PARTIAL · Observable PARTIAL · Settled/Repeatable PASS.

**Findings:** RC-04 (Medium).

**Scope:** no source/test/catalog/config/`lat.md/` file modified; no sibling folder touched.
