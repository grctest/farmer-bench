# Stage 11 — Failure modes and recovery

**Entity:** greenhouse seam / protected structures · **Verdict: Functional**

**Persona basis:** seed none executed (runtime not re-probed); ruleset `standard`; opening `standard`; horizon 365 days / 4 phases / 1460 ticks. Evidence **source-verified**.

## Full trace
| Trace element | Source symbol / location | Class |
|---|---|---|
| Public tool / action | `manage_greenhouse`, `repair_structure`, `protect_assets`, `sell_structure` | source-verified |
| Rejection codes | duplicate enable (`ALREADY_CONTAINED:100`), out-of-range setpoint (`setGreenhouseClimate:148`), controller fault (`greenhouse.ts:206+`), disease outbreak (settlement `:246`), invalid release (`releaseGreenhouseBeneficials:454`), flood (`infrastructure-assets.ts:1070`), double-sale guard | source-verified |
| Recovery | disable/re-enable, correct setpoint, repair/service, release right beneficial, protect, re-list | source-verified |
| Invariant / ledger | `invariants-extra.ts:1008`; `tick.ts:103`; `ledger.ts:141` | source-verified |

## Evidence matrix
| Claim | Symbol / line | Class | Gate | Result |
|---|---|---|---|---|
| Each failure has specific non-destructive code | cited gates | source-verified | Observable | PASS |
| Seam not sold as structure (`disableGreenhouseClimate` path) | `greenhouse-climate.ts:124` | source-verified | Settled | PASS |
| Double sale of protected structure prevented | sale guard + invariant | source-verified | Settled | PASS |
| Crop + energy state consistent across tick | `advanceGreenhouseNight:313`; energy ledger | source-verified | Settled | PASS |

**Gates:** all PASS.

**Findings:** none.

**Scope:** no source/test/catalog/config/`lat.md/` file modified; no sibling folder touched.
