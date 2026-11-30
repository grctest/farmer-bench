# Stage 2 — Certification

**Verdict:** Partially functional. Reduced-transition tiers can certify and earn a premium in one season; the catalog's headline `organic` (3-year, 18%) cannot (F09-01).

## Evidence matrix

| Claim | Current symbol / source | Evidence class | Status |
|---|---|---|---|
| Application/eligibility | `src/farmbench/engine/certifications.ts#createCertificationApplication` | source-verified | pass |
| Transition arithmetic | `certifications.ts#certificationDaysRemaining:133`, `#certificationUnreachableThisRun:176` | source-verified | **F09-01** |
| Record requirement | `certifications.ts#certificationRecordsComplete` | source-verified | pass |
| Night audit / suspension | `certifications.ts#auditCertificationsNight`; caller `finance/lending-night.ts#settlementSweepsNight:132` | source-verified | pass (now-fixed) |
| Premium resolution | `certifications.ts#resolveCertificationSale`, `#certificationPremiumPct` | source-verified | pass |
| Reachable in-season tiers | `catalog/data/certifications/certifications.json`: `organic_transitional` (0y/9%), `pollinator_friendly` (0y/6%) | committed-artifact + source | pass |

## Complete trace

- **Exposed:** `apply_certification` and `log_certification_record` have one entry each; schema admits eligible acres/crops and fee confirmation.
- **Reachable:** application requires eligible crop/acres and explicit fee confirmation; unreachable tier is disclosed via `unreachableThisRun`.
- **Executed:** handler → `createCertificationApplication`; `auditCertificationsNight` fires from the fixed Night order in `settlementSweepsNight`; fraud/suspension mutate persisted status.
- **Effective:** `resolveCertificationSale` pays premium only for certified, crop-covered, record-complete applications. Source arithmetic: `1095 > 365 - day` is true every day of year 0 for `organic` (F09-01).
- **Observable/recoverable:** status tools show remaining days and unreachable flags; refusal is non-destructive with fee disclosed.
- **Settled/durable:** fee posts once; audit outcomes persist; invariants bound application state.
- **Repeatable/economical:** a second `organic_transitional` cycle works; 3-year `organic` is impossible in-horizon.
- **Finding link:** F09-01.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Fully functional in current source (no open finding maps to this stage). Current relevant symbols: `src/farmbench/engine/certifications.ts#certificationHabitatWorkRecorded`, `src/farmbench/engine/certifications.ts#certificationLowDriftTicketRecorded`, `src/farmbench/engine/certifications.ts#POLLINATOR_LOW_DRIFT_MIN_BUFFER_M`, `src/farmbench/engine/programs.ts#fsaElectionDayFor`. Historical stage analysis above is retained; no runtime probe was run.
