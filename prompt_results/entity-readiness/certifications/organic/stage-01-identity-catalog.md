# Stage 1 — Identity and catalog (`organic` re-run)

**Stage verdict:** Partially functional — catalog/profile source-verified; reachability honest; observation drift remains.

**Persona / evidence record.** Fixed seed `rerun-b013-fixed-seed` (recorded only; no public-dispatcher probe, `bun test`, full check chain or live model provider), ruleset `standard` (`catalog/data/run-modes/modes.json`), opening scenario `standard` (`engine/state/opening-scenarios.ts#CANONICAL_OPENING_ID`), horizon 365 days (yearIndex 0, days 1–365). Source-first; prior reports used only for finding-ID continuity.

**source-verified** = current `src/`/`lat.md/` direct read; **committed-artifact** = shipped catalog/register/report row as dated evidence only; **runtime-probed** = executed fixed-seed dispatcher probe (none in this re-run); **historical** = superseded prior claim.

## Complete trace (tool → handler → engine → settlement)

| Gate | Current reality | Evidence class |
|---|---|---|
| Exposed | `get_certifications` (`certification.ts:340-439`) publishes all programs; exactly one `organic` definition: catalog row plus deduped engine fallback (`certifications.ts:163-173`). | source-verified + committed-artifact |
| Reachable | UNREACHABLE in 365 days: transition_years 3 → certifiedAt = start+1,095 days; disclosed by CONFIRM_REQUIRED and reachableThisRun:false. Not a defect under this prompt. | source-verified + committed-artifact |
| Executed | Catalog loader feeds `definitionsFrom(context)` (`certification.ts:31-38`). | source-verified |
| Effective | Terms: 18%, 3,000¢/acre, 1 record(s), 25% audit, 3 transition year(s) (`certifications.json:8-32`). | committed-artifact |
| Observable | `get_certifications.availablePrograms` publishes terms and `reachableThisRun` (`certification.ts:356-370`). | source-verified |
| Settled | No settlement at identity stage; `activeCertifications:193-217` gates on certified status. | source-verified |
| Repeatable | Catalog row is authoritative because the fallback appends only when absent. | source-verified |

## Evidence matrix

| Claim | Source symbol | Class | Status |
|---|---|---|---|
| Catalog identity and terms | `certifications.json:8-32` | committed-artifact | Reproduces |
| Exactly one definition | `certifications.ts:163-173` | source-verified | Reproduces — CER-06 resolved |
| get_certifications exposure | `certification.ts:340-439` | source-verified | Reproduces — CER-04 resolved |
| Reachability claim honest | `certifications.ts:175-181; certification.ts:122-142,366-369` | source-verified | Reproduces |

## Analysis

UNREACHABLE in 365 days: transition_years 3 → certifiedAt = start+1,095 days; disclosed by CONFIRM_REQUIRED and reachableThisRun:false. Not a defect under this prompt. No category-specific practice gate: commodity acreage check only (beneficials of `certificationPracticeReady:316-328,372-378`).

## Findings carried by this stage

CER-03
