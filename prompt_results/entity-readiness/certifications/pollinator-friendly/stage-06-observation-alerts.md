# Stage 6 - Observation and alerts

**Verdict: Partial.** Status, record completeness and a generic enabling tool are observable through `get_certifications` and the sales credentials slice, but there is no pollinator-specific readiness view, no record due date, no payment day, no enrolled acres, and the enabling tool is wrong while a claim is suspended. `get_programs` does not expose certifications at all.

Worked example: seed `1`, `realism_v1`, `standard` opening, 365 days / 1,460 ticks. No runtime probe.

## Evidence matrix

| Gate | Reality | Evidence | Class |
|---|---|---|---|
| Status disclosed | `sales.credentials.certifications[]` carries `status` from `certificationStatusFromState`; `get_certifications` carries status from `certificationStatus`. | `src/farmbench/engine/observe-views.ts:1622-1659`; `src/farmbench/tools/registry/certification.ts:443-472` | source-verified |
| Due dates | No record-due deadline exists for pollinator. The only certification deadlines are `certification_expiry` (dead, no writer) and `certification_reinstatement` (only while suspended, and it is stamped due *today* rather than `suspendedUntilDay`). The `transition_completion` deadline is organic-transitional only. | `src/farmbench/engine/observe-alerts.ts:759-782,1044-1060` | source-verified |
| Eligible acres/crops | Crops are published (`cropIds`); enrolled acres are not, in either `get_certifications` or observation. | `observe-views.ts:1646`; `certification.ts:409-432` | source-verified |
| Payment day | None exists: the premium is paid inside each sale, not on a scheduled day. Not published as a concept. | `certifications.ts:1039-1223` | source-verified |
| Next enabling tool | `recordsComplete ? get_certifications : log_certification_record` in observation; in `get_certifications`, `reinstate_certification` is never named - a suspended claim points at `get_certifications` (stored status) or `log_certification_record`. | `observe-views.ts:1655-1657`; `certification.ts:486-496` | source-verified |
| Practice predicate disclosed | No. `certificationPracticeReady`, `certificationLowDriftTicketRecorded` and `certificationHabitatWorkRecorded` are not projected into any observation; only the grass-fed card publishes `eligibility`. | `observe-views.ts:1102-1245`; `certification.ts` | source-verified |
| Alerts | Reinstatement deadline names `reinstate_certification`; compliance requirement rows carry the stored status and a `reinstate_certification`/`log_certification_record`/`apply_certification` tool. | `observe-alerts.ts:759-782`; `src/farmbench/engine/compliance.ts:972-990` | source-verified |
| `get_programs` | FSA/CRP only; no certification rows. | `src/farmbench/tools/registry/observe.ts:1304-1410` | source-verified |

## Trace

| Element | Value |
|---|---|
| Public tools/actions | `get_observation` (sales slice), `get_certifications`, `get_nmp_status` (certification requirement rows), `get_programs` (absent). |
| Exact schema | `get_certifications`: no declared `inputSchema` (generated fallback, no required args). `get_programs`: no args. |
| Registration / availability | Observe-domain reads, phase `*`; `get_certifications` is read-only and reflection-eligible. |
| Handler / projection | `buildSalesObservationSlices` (`observe-views.ts:1248-1659`); `welfareCertificationView`/`grassFedCertificationView` (`1102-1245`); `namedDeadlines` (`observe-alerts.ts`); `complianceRequirements` (`compliance.ts`). |
| Engine mutation | None (read-only). |
| Scheduler / Night caller | Deadlines are rebuilt per observation from state; no writer. |
| Persisted state | `extendedSystems.certifications.applications[]`. |
| Invariants | `assertCertifications`. |
| Observation / alert | As in the matrix. |
| Ledger / NAV | No posting; NAV bucket read (stage 8). |
| Source symbols | `certificationStatusFromState`, `certificationRecordsComplete`, `certificationDaysUntilReinstatement`, `namedDeadlines`, `complianceRequirements`. |
| Evidence class | source-verified; runtime behavior **not re-probed**. |

## Findings

- **PF-N8 (Medium)** - no pollinator-specific observation, no enrolled acres/payment day, `get_programs` omits certifications, and the enabling tool is wrong for suspended claims.
- **PF-N14 (Low)** - `seededAuditSchedule` lists every day of the year on which the draw would fire (~55 days at 15%) as if each were an audit opportunity, but the Night audit runs at most once per application per year because of the `certification_audited:<app>:<year>` marker.
- **CER-07 (Low)** - the expiry deadline can never appear because `expiresAt` is never written.
