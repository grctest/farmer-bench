# Stage 5 — Operation and capacity

**Entity:** `greenhouse` field seam · **Verdict: Functional**

**Persona basis:** seed none executed (runtime not re-probed); ruleset `standard`; opening `standard`; horizon 365 days / 1460 ticks. Evidence **source-verified**.

## Full trace
| Trace element | Source symbol / location | Class |
|---|---|---|
| Public tool / action | `manage_greenhouse action=scout|beneficials` (`:110-185`) | source-verified |
| Handler | `scoutGreenhouse`, `releaseBeneficials` + `releaseGreenhouseBeneficials` | source-verified |
| Scheduler / Night caller | `advanceGreenhouseNight` (`labor-system.ts:698`) | source-verified |
| Work order / cost | beneficial lot consumption, `paid.costCents` (`:164-183`) | source-verified |

## Evidence matrix
| Claim | Symbol / line | Class | Gate | Result |
|---|---|---|---|---|
| Scout produces real pest observations | `registry/greenhouse.ts:110-124` | source-verified | Effective | PASS |
| Beneficial release changes crop pest pressure | `:125-185` | source-verified | Effective | PASS |
| Night advances each active crop once | `advanceGreenhouseNight:313` | source-verified | Executed | PASS |
| Water/energy debited through ledger | `water-operations.ts`, `postLedgerEntry` | source-verified | Settled | PASS |
| Rejected action rolls back | early returns with unchanged state | source-verified | Recoverable | PASS |

**Gates:** all PASS.

**Findings:** None.

**Scope:** no source/test/catalog/config/`lat.md/`/prompt/reference file modified; no sibling folder touched.
