# Stage 2 — Certification

Verdict: **Partially functional** (audit hook is now live; headline premium is horizon-blocked).

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | Pass | `apply_certification`, `log_certification_record` — one entry each (`certification.ts`) (source-verified) |
| Reachable | Pass | Catalog certification ids, acres, crops, cash, owner hours, explicit unused-fee confirmation (source-verified) |
| Executed | Pass | `createCertificationApplication` (`certifications.ts:697`) persists; `auditCertificationsNight` now called by `finance/lending-night.ts:132` (source-verified) |
| Effective | Partial | `organic_transitional` (0 years, 9%) and `local_csa` (0 years, 12% on declaring channels) reachable; `organic` (3 years, 18%) unreachable (source-verified) |
| Observable/recoverable | Pass | `unreachableThisRun`, suspension/reinstatement days, specific rejection codes (source-verified) |
| Settled/durable | Pass | `assertCertificationState` bounds; `suspendCertification` persists status (source-verified) |
| Repeatable/economical | Not verifiable | No fixed-seed season run; no 18% premium inside horizon |

## Trace

`certificationUnreachableThisRun` (`:176`) returns `definition.transition_years * 365 > 365 - clock.day`; with catalog `organic.transition_years = 3`, `1095 > 365 - day` always holds, so the 18% tier cannot certify within the run. `certificationsWithTransitional` (`:161`) appends `organic_transitional` only when the catalog omits it; the catalog includes it (0 years, 9%). `local_csa` (0 years, 12%) requires an outlet whose `requires_certification` matches (catalog markets.json:160). `auditCertificationsNight` (`certifications.ts:592`) is wired from `lending-night.ts:132`, so nightly suspension now fires. Finding **F09-01 (Medium)** and stale-doc **F09-03 (Low)** are recorded in [findings-and-fixes.md](findings-and-fixes.md). No runtime probe was run.
