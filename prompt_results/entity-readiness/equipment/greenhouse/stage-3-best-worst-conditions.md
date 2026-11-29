# Stage 3 — Best and worst conditions

**Entity:** `greenhouse` field seam · **Verdict: Partial (G2-02)**

**Persona basis:** seed none executed (runtime not re-probed); ruleset `standard`; opening `standard`; horizon 365 days / 1460 ticks. Evidence **source-verified**.

## Full trace
| Trace element | Source symbol / location | Class |
|---|---|---|
| Handler | `greenhouseDiseaseFactor:196`, `ForDay:215`, `Settlement:246` | source-verified |
| Scheduler / Night caller | `advanceGreenhouseNight:313`; `labor-system.ts:698` | source-verified |
| Settlement authority | `agronomy.ts:1156` settlement factor | source-verified |
| Observation | `registry/greenhouse.ts:206-223` | source-verified |

## Evidence matrix
| Claim | Symbol / line | Class | Gate | Result |
|---|---|---|---|---|
| Disease rises from humidity/temp/wetness | `greenhouse-climate.ts:196,215` | source-verified | Effective | PASS |
| Night applies overnight temp + disease | `advanceGreenhouseNight:313` | source-verified | Executed | PASS |
| Disease reduces yield/quality at settlement | `agronomy.ts:1156` | source-verified | Effective | PASS |
| Status factor equals settlement factor | `registry/greenhouse.ts:206` vs `agronomy.ts:1156` | source-verified | Observable | PARTIAL (G2-02) |

**Gates:** functional gates PASS; Observable PARTIAL.

**Findings:** G2-02 (Medium, narrowed).

**Scope:** no source/test/catalog/config/`lat.md/`/prompt/reference file modified; no sibling folder touched.
