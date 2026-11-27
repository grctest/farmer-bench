# Stage 6 — Observation and alerts (`pollinator_friendly`)

**Evidence frame:** seed `farmbench`, ruleset `standard`, 365-day horizon. Source-only; no runtime probe.

## Evidence matrix

| Disclosure | Source symbol / location | Evidence class | Result |
|---|---|---|---|
| Status, transition remaining, records complete, next tool | `tools/registry/certification.ts#get_certifications:371-435` | source-verified | Present |
| Per-program audit probability, record requirement, eligible crops, fee, premium, reachability | `certification.ts:356-370` | source-verified | Present |
| Certification block in `buildObservation` | `engine/observe.ts#buildObservation:2420-2460` (domains/capacity/notices/opportunities; `allowExternalLabor`) | source-verified | Partial |
| Withheld-premium alert | `certifications.ts#resolveCertificationSale:1014-1029` (`CERTIFICATION_PREMIUM_WITHHELD`) | source-verified | Present, unreachable in-year |
| Payment day | — | source-verified | Not applicable: premium is applied at sale, not on a calendar payment day |

## Complete trace

- **Exposed / reachable:** `get_certifications` is a `phase:'*'` read-only tool (`certification.ts:343-344`), so status is observable in every phase. It requires no domain prerequisite.
- **Executed:** the handler joins persisted applications (`extendedSystems.certifications`) with catalog definitions and emits `status` from `certificationStatus`, `daysRemaining` from `certificationDaysRemaining`, `expectedRecords`, `recordsComplete`, `lastAuditYearIndex`, `lastAuditPassed`, `lastAuditSkipped` and `enablingTool` (`certification.ts:381-428`).
- **Effective:** an enrolled-but-incomplete certified claim names `log_certification_record`; otherwise the hint is `get_certifications` (`418-427`). A missed nightly audit is disclosed via a `cert_audit_skipped:` marker filtered against the current year (`413-417`).
- **Gap (Low):** the compact `buildObservation` surface (`observe.ts:2420-2460`) publishes opportunities, notices and domain/capacity blocks but does not itself render certification status, eligible acres/crops or a due date; those live in the separate `get_certifications` read. An agent restricted to the compact observation must call the certification tool to see the next enabling step. This is friction, not hidden state.
- **Due dates / payment day:** `daysRemaining` is derived from `startedAt + transition_years*365` (`certifications.ts:132-145`); for this entity it stays ~730 and never reaches zero in-year. There is no scheduled payment day in source; the 6% is a sale-time price adjustment (`certifications.ts:945-975`).
- **Recovery disclosure:** a withheld premium names the incomplete application ids in `CERTIFICATION_PREMIUM_WITHHELD` (`certifications.ts:1022-1026`) — specific and non-destructive. It cannot occur for this entity in-year.

## Verdict

**Partially functional.** The dedicated tool discloses status, prerequisites and next tool; the compact observation requires a second read. Payment-day disclosure is not applicable to the implemented sale-time premium model.
