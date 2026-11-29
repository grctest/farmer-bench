# Stage 1 — Identity, catalog and acquisition

**Entity:** `greenhouse` field seam / protected structures · **Verdict: Partial (G2-01, G2-04)**

**Persona basis:** seed none executed (runtime not re-probed); ruleset `standard`; opening `standard`; horizon 365 days / 1460 ticks. Evidence **source-verified**.

## Full trace
| Trace element | Source symbol / location | Class |
|---|---|---|
| Public tool / action | `manage_greenhouse` (`registry/greenhouse.ts:38`) | source-verified |
| Registration / availability | `domain: 'field_work'`, one entry, action enum (`:42-57`) | source-verified |
| Handler | `enable`/`disable` (`:58-71`) → `enableGreenhouseClimate:90`, `disableGreenhouseClimate:128` | source-verified |
| Engine mutation | `withClimate` writes `field.greenhouseClimate` | source-verified |
| Distinctness | protected structures in `state.structures`, seam on field | source-verified |

## Evidence matrix
| Claim | Symbol / line | Class | Gate | Result |
|---|---|---|---|---|
| Seam instantiated from persisted state | `greenhouse-climate.ts:103-117` | source-verified | Executed | PASS |
| No shadow buyable-machine registration | single `manage_greenhouse` | source-verified | Exposed | PASS |
| Second enable cannot mint duplicate | `ALREADY_CONTAINED` (`:100-102`) | source-verified | Settled | PASS |
| Bare field prerequisite unpublished | `greenhouse-climate.ts:97-99` | source-verified | Observable | PARTIAL (G2-01) |
| Single-tool action enum | `registry/greenhouse.ts:38-241` | source-verified | Documentation | PARTIAL (G2-04) |

**Gates:** functional gates PASS; Observable/Documentation PARTIAL.

**Findings:** G2-01 (Medium), G2-04 (Low).

**Scope:** no source/test/catalog/config/`lat.md/`/prompt/reference file modified; no sibling folder touched.
