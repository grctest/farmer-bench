# Stage 7 — Failure modes and recovery (`organic_transitional` re-run)

**Stage verdict:** Partially functional — codes are specific and non-destructive; forged premium and duplicate enrolment are prevented.

**Persona / evidence record.** Fixed seed `rerun-b013-fixed-seed` (recorded only; no public-dispatcher probe, `bun test`, full check chain or live model provider), ruleset `standard` (`catalog/data/run-modes/modes.json`), opening scenario `standard` (`engine/state/opening-scenarios.ts#CANONICAL_OPENING_ID`), horizon 365 days (yearIndex 0, days 1–365). Source-first; prior reports used only for finding-ID continuity.

**source-verified** = current `src/`/`lat.md/` direct read; **committed-artifact** = shipped catalog/register/report row as dated evidence only; **runtime-probed** = executed fixed-seed dispatcher probe (none in this re-run); **historical** = superseded prior claim.

## Complete trace (tool → handler → engine → settlement)

| Gate | Current reality | Evidence class |
|---|---|---|
| Exposed | All codes are returned from `apply_certification`, `log_certification_record` and the sale resolver. | source-verified |
| Reachable | Agent can trigger ineligible acres, unreachable transition, missing practice, missing cash, duplicate, bad evidence and incomplete records. | source-verified |
| Executed | Every rejection returns untouched `state`; no fee or record post. | source-verified |
| Effective | Codes: `UNKNOWN_CERTIFICATION`, `ALREADY_ENROLLED`, `VALIDATION_ERROR`, `CONFIRM_REQUIRED`, `FIELD_PRACTICE_INELIGIBLE`, `INSUFFICIENT_FUNDS`, `CERTIFICATION_PREMIUM_WITHHELD`. | source-verified |
| Observable | Withheld notice names the incomplete application ids and the audit suspension (`certifications.ts:1014-1028`). | source-verified |
| Settled | No cash is minted; fraud fines can create accounts payable (`certifications.ts:534-542`). | source-verified |
| Repeatable | Reinstatement is a distinct fee-bearing path (`certifications.ts:819-860`). | source-verified |

## Evidence matrix

| Claim | Source symbol | Class | Status |
|---|---|---|---|
| Ineligibility / acres / practice | `certification.ts:100-150` | source-verified | Reproduces |
| Unreachable transition | `certification.ts:122-142` | source-verified | Reproduces |
| Lapsed / incomplete records | `certifications.ts:442-474,1007-1013` | source-verified | Reproduces |
| Ineligible crop/outlet | `certifications.ts:183-191,433-440; certification.ts:909-921` | source-verified | Reproduces |
| Caller-forged premium | `certifications.ts:945-975` | source-verified | Reproduces |
| Duplicate enrolment/payment | `certification.ts:85-99; sell paths` | source-verified | Reproduces |

## Analysis

Recovery is state-based: file corroborated dated records, lift a suspension with the published fee, or wait for a lapsed status. No rejection path mutates cash, ledger or applications.

## Findings carried by this stage

None reproduced in current source.
