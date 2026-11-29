# Stage 3 — Record and practice duties (`pollinator_friendly` re-run)

**Stage verdict:** Partially functional — authoritative records gate live, but a bare counter can be filed and observation disagrees.

**Persona / evidence record.** Fixed seed `rerun-b013-fixed-seed` (recorded only; no public-dispatcher probe, `bun test`, full check chain or live model provider), ruleset `standard` (`catalog/data/run-modes/modes.json`), opening scenario `standard` (`engine/state/opening-scenarios.ts#CANONICAL_OPENING_ID`), horizon 365 days (yearIndex 0, days 1–365). Source-first; prior reports used only for finding-ID continuity.

**source-verified** = current `src/`/`lat.md/` direct read; **committed-artifact** = shipped catalog/register/report row as dated evidence only; **runtime-probed** = executed fixed-seed dispatcher probe (none in this re-run); **historical** = superseded prior claim.

## Complete trace (tool → handler → engine → settlement)

| Gate | Current reality | Evidence class |
|---|---|---|
| Exposed | `log_certification_record` phase M/A/E with fieldId/herdId/kind/day/yearIndex aliases (`certification.ts:209-236`). | source-verified |
| Reachable | Requires an existing application and corroborated dated work (`certification.ts:264-293`). | source-verified |
| Executed | Evidence-free input still reaches `recordCertificationPractice`, which bumps recordCount (`certifications.ts:737-772`). | source-verified |
| Effective | `certificationRecordsComplete:442-474` requires 1 dated evidence record(s) per certified year; failure triggers seeded audit/suspension. | source-verified |
| Observable | Result reports recordCount, recordsComplete, evidenceFiled (`certification.ts:314-326`); `get_certifications` publishes expectedRecords. | source-verified |
| Settled | No sale is blocked; the premium is withheld and a fraud fine posted if an audit catches the gap. | source-verified |
| Repeatable | `auditCertificationsNight` is idempotent per day via `certificationNightAuditKey` (`certifications.ts:498-501,605-615`). | source-verified |

## Evidence matrix

| Claim | Source symbol | Class | Status |
|---|---|---|---|
| Authoritative records gate | `certifications.ts:442-474` | source-verified | Reproduces |
| Evidence corroboration | `certifications.ts:381-425` | source-verified | Reproduces — day-agnostic (PF-N2) |
| Bare counter accepted | `certification.ts:254-263,294-326; certifications.ts:758-760` | source-verified | Reproduces — CER-05 |
| Audit/suspension live | `certifications.ts:592-694; lending-night.ts:130-142` | source-verified | Reproduces |

## Analysis

The annual requirement for this entity is 1 record(s) (`certifications.json:120-141`). A missing record produces `CERTIFICATION_PREMIUM_WITHHELD` at sale with a specific reason and the next enabling tool `log_certification_record` (`certification.ts:418-427,1007-1029`).

## Findings carried by this stage

CER-01, CER-05, PF-N2
