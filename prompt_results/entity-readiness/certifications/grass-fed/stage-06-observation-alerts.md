# Stage 6 — Observation and alerts

## Verdict

**Partially functional** (source-verified; runtime not re-probed). Status, terms, eligibility and the enabling tool are published, but the grass-fed card omits the enabling tool, the status readout self-loops for a suspended claim (CER-18), a lapsed suspension leaves a phantom reinstatement deadline (CER-19), and `lastAuditSkipped` misses sale-path skips (CER-20).

## Scope

Verify `get_certifications` and `buildObservation` disclose the certification's current status, due dates, eligible acres/crops, payment day and next enabling tool.

## Evidence matrix

| Claim | Evidence (file#symbol) | Class |
|---|---|---|
| `get_certifications` returns `availablePrograms` (terms, `reachableThisRun`, `premiumCarryoverOnly`, `eligibleCrops`, `eligibleProducts`) and per-application status/records/audit | `certificationToolEntries` order 77 | source-verified |
| `get_certifications` publishes `enablingTool: 'log_certification_record'` when certified-but-incomplete, else `'get_certifications'` | same handler | source-verified |
| `get_certifications` publishes a non-bookable seeded `auditSchedule` (basis, probability, seedBound) and never the draw day | `#seededAuditSchedule` | source-verified |
| `grassFedCertificationView` publishes status, premium, fee, audit chance, annual record requirement, transition fields, `activationNote`, `productIds`, `recordsComplete`, `recordCount`, `expectedRecords`, `records`, `grazingHerds`, `pasture`, `eligibility`, `notModelled` | `observe-views.ts#grassFedCertificationView` | source-verified |
| `buildObservation` includes `grassFedCertification` (absent only with no grazing herd/pasture/paddock/application) | `observe.ts#buildObservation`; `#buildObservationTail` | source-verified |
| Sales credentials slice publishes each application's `status`, `recordsComplete`, `enablingTool`, `premiumPct`, `feeCentsPerAcre`, `expectedRecords` | `#buildSalesObservationSlices` | source-verified |
| `namedDeadlines` publishes `certification_expiry` (only when `expiresAt` is set), `certification_reinstatement` (when `suspendedUntilDay` set), and `transition_completion` (only `organic_transitional`) | `observe-alerts.ts#namedDeadlines` | source-verified |
| A withheld premium emits `CERTIFICATION_PREMIUM_WITHHELD` | `#resolveCertificationSale` | source-verified |
| The grass-fed card has no `enablingTool` field | `GrassFedCertificationObservation` interface | source-verified |

## End-to-end trace

| Link | Detail | Class |
|---|---|---|
| Public read | `get_certifications` (phase `'*'`), `get_observation` (phase `'*'`), `get_nav_breakdown` (NAV bucket) | source-verified |
| Schema | read-only fallback schema; `query`/`limit` etc., no state args | source-verified |
| Handler | `get_certifications`; `buildObservation` (→ `buildObservationTail`) | source-verified |
| Engine read | `#certificationStatus` / `#certificationStatusFromState`, `#certificationRecordsComplete`, `#certificationExpectedRecords`, `#certificationPracticeReady`, `#certificationUnreachableThisRun` | source-verified |
| Persisted source | `extendedSystems.certifications.applications`; `programsState.applications` markers; `state.paddocks`, `state.livestock` | source-verified |
| Observation | `Observation.grassFedCertification`; `Observation.sales.credentials.certifications`; `deadlines[]` | source-verified |
| Alert | `CERTIFICATION_PREMIUM_WITHHELD`; Night audit notice; `certification_reinstatement` deadline | source-verified |
| Key symbols | `#grassFedCertificationView`, `#buildSalesObservationSlices`, `#namedDeadlines`, `#seededAuditSchedule` | source-verified |

## Due dates, payment day and eligible acres/crops for `grass_fed`

- **Status:** `grassFedCertification.status` uses `#certificationStatusFromState` (clock-derived; suspension lapses without a tool call).
- **Due dates:** `grass_fed` has `transition_years: 0` and no `expiresAt`, so no transition/expiry deadline is emitted. `namedDeadlines` emits a `certification_reinstatement` row only while suspended. There is **no** deadline or alert for the annual record requirement — the agent must read `recordsComplete`/`expectedRecords` from the card or `get_certifications`.
- **Eligible acres/crops:** the card publishes `pasture.pastureAcres`, `paddockCount`, `grazingHerds`, `eligibility` and `productIds`; `get_certifications` publishes `eligibleProducts` (four products) and `eligibleCrops: []` (filtered by `#certificationCoversCrop`). There is no explicit "eligible grazed acres" field; `pastureAcres` is descriptive and not the predicate (CER-25).
- **Payment day:** none — the 10% premium is paid at sale (stated in `activationNote`). There is no annual certification payment.
- **Next enabling tool:** present on `get_certifications` and on `sales.credentials` (`log_certification_record` while incomplete); **absent from the grass-fed card** (CER-18). For a suspended claim both publish `get_certifications`/`log_certification_record`, never `reinstate_certification` (CER-18).

## Defects in this stage

- **CER-18 (Low):** `get_certifications.enablingTool` returns `get_certifications` for a suspended application (self-loop) instead of `reinstate_certification`, and `GrassFedCertificationObservation` carries no enabling-tool field at all.
- **CER-19 (Low):** `namedDeadlines` pushes a `certification_reinstatement` deadline whenever `suspendedUntilDay` is set, even after the suspension has lapsed; because it wraps a past day into `yearIndex + 1` it publishes a phantom future deadline for a claim that is already certified again.
- **CER-20 (Low):** `get_certifications.lastAuditSkipped` only matches the `cert_audit_skipped:` prefix written by the Night path; the shared `certification_audited:<id>:<year>:skipped` marker written by the sale path is not reported.
