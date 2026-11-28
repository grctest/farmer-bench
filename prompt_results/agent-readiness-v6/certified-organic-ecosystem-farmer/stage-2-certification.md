# Stage 2 — Certification

**Verdict:** Partially functional. Reduced-transition tiers can certify and earn a premium in one season; the catalog's headline `organic` (3-year, 18%) cannot (F09-01).

## Evidence matrix

| Claim | Current symbol / source | Evidence class | Status |
|---|---|---|---|
| Application creation / eligibility | `src/farmbench/engine/certifications.ts#createCertificationApplication:697` | source-verified | pass |
| Transition arithmetic | `certifications.ts#certificationDaysRemaining:133`, `#certificationUnreachableThisRun:176` | source-verified | **F09-01** |
| Record requirement | `certifications.ts#certificationRecordsComplete:443` | source-verified | pass |
| Night audit / suspension | `certifications.ts#auditCertificationsNight:592`; caller `finance/lending-night.ts#settlementSweepsNight:105` | source-verified | pass (now-fixed) |
| Premium resolution | `certifications.ts#resolveCertificationSale:884`, `#certificationPremiumPct:223` | source-verified | pass |
| Reachable in-season tiers | `catalog/data/certifications/certifications.json`: `organic_transitional` (0y/9%), `pollinator_friendly` (0y/6% after `d65e9624`) | source-verified | pass |

## Complete trace

- **Exposed:** `apply_certification` (`certification.ts:46`) and `log_certification_record` (:212) have one entry each; schema admits eligible acres/crops and confirmation of unused fee.
- **Reachable:** application requires eligible crop/acres and explicit fee confirmation; unreachable tier is disclosed via `unreachableThisRun` rather than silently accepted.
- **Executed:** handler → `createCertificationApplication`; `auditCertificationsNight` fires from the fixed Night order in `settlementSweepsNight`; fraud/suspension paths mutate persisted application status.
- **Effective:** `resolveCertificationSale` pays `certificationPremiumPct` only for certified, crop-covered, record-complete applications. Source arithmetic: `certificationUnreachableThisRun` returns `transition_years * 365 > 365 - clock.day`; for `organic` this is `1095 > 365`, true on every day of year 0, so no 18% premium is reachable in-season (F09-01).
- **Observable/recoverable:** status tools show remaining days and unreachable flags; refusal is non-destructive with the fee disclosed.
- **Settled/durable:** fee posts once; audit outcomes persist across ticks; `state/invariants` bound application state.
- **Repeatable/economical:** a second `organic_transitional` cycle works; 3-year `organic` is impossible inside the horizon.
- **Finding link:** F09-01.
