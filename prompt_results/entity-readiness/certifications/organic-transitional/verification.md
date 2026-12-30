# Verification

Static re-verification on 2026-12-28 against the current `src/` and `lat.md/` tree. **No runtime probe was executed; no `bun test`, check chain, or model provider was run.** Every claim in this report is `source-verified` unless explicitly marked otherwise.

## Scenario recorded (not executed)

- Seed: `scenario-crops-only`
- Ruleset: `realism_v1`
- Opening scenario: `crops-only-year` (`buildStartingState`: baseAcres corn 20 / soybean 16 / winter_wheat 4, cash 10,000,000¢)
- Horizon: 365 days / 1,460 ticks / 4 phases per day

## Source symbol anchors

Occurrence counts are non-test identifier matches from `rg` over `src/farmbench`; "uses" = total occurrences including declaration.

| Anchor | File present | Exported | Uses | Live caller present |
|---|---|---|---|---|
| `src/farmbench/engine/certifications.ts#certificationStatus` | yes | yes | 18 | yes (`apply_certification`, `get_certifications`, `activeCertifications`) |
| `src/farmbench/engine/certifications.ts#certificationUnreachableThisRun` | yes | yes | 11 | yes (`apply_certification`, `get_certifications`, observation) |
| `src/farmbench/engine/certifications.ts#certificationCoversCrop` | yes | yes | 11 | yes (premium, resolver, readouts) |
| `src/farmbench/engine/certifications.ts#certificationPremiumPct` | yes | yes | 26 | yes (`resolveCertificationSale`) |
| `src/farmbench/engine/certifications.ts#certificationRecordsComplete` | yes | yes | 21 | yes (sale, night, packet, views) |
| `src/farmbench/engine/certifications.ts#resolveCertificationSale` | yes | yes | 19 | yes (6 sale tools) |
| `src/farmbench/engine/certifications.ts#ORGANIC_TRANSITIONAL_DEFINITION` | yes | yes | 2 | yes (`certificationsWithTransitional`) |
| `src/farmbench/engine/certifications.ts#auditCertificationsNight` | yes | yes | 3 | yes (`settlementSweepsNight`) |
| `src/farmbench/engine/certifications.ts#recordCertificationPractice` | yes | yes | 8 | yes (`log_certification_record`, `assign_task`) |
| `src/farmbench/engine/certifications.ts#certificationAuditFires` | yes | yes | 5 | yes (audit decision) |
| `src/farmbench/engine/certifications.ts#suspendCertification` | yes | yes | 8 | yes (night, sale, packet) |
| `src/farmbench/engine/certifications.ts#certificationLowDriftTicketRecorded` | yes | yes | 2 | yes (practice gate, pollinator) |
| `src/farmbench/engine/certifications.ts#certificationHabitatWorkRecorded` | yes | yes | 2 | yes (practice gate, pollinator) |
| `src/farmbench/engine/certifications.ts#POLLINATOR_LOW_DRIFT_MIN_BUFFER_M` | yes | yes | 2 | yes (predicate) |
| `src/farmbench/engine/programs.ts#fsaEligibility` | yes | yes | 8 | yes (`programs` tool, `fsaEligibilityForState`) |
| `src/farmbench/engine/programs.ts#arcPaymentCents` | yes | yes | 7 | yes (`fsa.ts`, `postFsaArcPlc`) |
| `src/farmbench/engine/programs.ts#crpEnrollmentEffects` | yes | yes | 6 | yes (`enroll_crp` readout) |
| `src/farmbench/engine/programs.ts#allocateExtendedPrograms` | yes | yes | 4 | yes (program allocation) |
| `src/farmbench/engine/programs.ts#postFsaArcPlc` | yes | yes | 3 | yes (`settlementSweepsNight`) |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | 17 | yes (observation producer) |
| `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | yes | yes | 29 | yes (dispatcher, persistence, verify-run) |
| `src/farmbench/engine/reputation.ts#regulatorStandingView` | yes | yes | 3 | yes (`observe-views.ts`) |

No zero-caller anchors were found among the cited symbols.

## Source files cited

- `src/farmbench/catalog/data/certifications/certifications.json` — present, contains one `organic_transitional` row
- `src/farmbench/engine/certifications.ts` — present
- `src/farmbench/engine/programs.ts` — present
- `src/farmbench/engine/observe.ts` — present
- `src/farmbench/engine/observe-views.ts` — present (`buildSalesObservationSlices` exported; `salesView` is a local binding, not an export — prior F-01 was a naming confusion)
- `src/farmbench/engine/observe-alerts.ts` — present
- `src/farmbench/engine/reputation.ts` — present
- `src/farmbench/engine/state/invariants.ts` / `invariants-extra.ts` — present
- `src/farmbench/engine/finance/lending-night.ts` — present (`auditCertificationsNight` caller)
- `src/farmbench/engine/finance-system.ts` — present
- `src/farmbench/engine/systems.ts` — present (`certificationDefinitions` wired)
- `src/farmbench/tools/registry/certification.ts` — present
- `src/farmbench/tools/registry/compliance.ts` — present (`reinstate_certification`)
- `src/farmbench/tools/registry/programs.ts` — present
- `src/farmbench/tools/registry/markets.ts`, `markets-tool-sell-spot.ts`, `market-channels.ts`, `logistics.ts`, `markets-specialty.ts`, `registry-livestock-sales.ts`, `community.ts`, `advanced-systems.ts`, `labor.ts` — present

## lat.md references (read for intent)

Files read directly under `lat.md/` (non-test): `compliance-trade.md`, `information-programs.md`, `marketing-channels.md`, `events-markets.md`, `finance-night.md`, `scoring.md`, `tool-catalog.md`, `tool-domains.md`, `tool-plumbing.md`, `tools.md`, plus root `README.md` and `CHANGELOG.md`. Specific anchors resolved:

| Reference | Resolved |
|---|---|
| `lat.md/compliance-trade.md#Certifications` | yes |
| `lat.md/compliance-trade.md#Finance, certification and program authority` | yes |
| `lat.md/information-programs.md#Programs` | yes |
| `lat.md/finance-night.md` (settlementSweepsNight chain) | yes |
| `lat.md/scoring.md` (NAV buckets) | yes |
| `lat.md/marketing-channels.md`, `lat.md/events-markets.md` | yes |
| `lat.md/tool-catalog.md#Compliance, certification, and documents` | yes |
| `lat.md/tool-domains.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md` | yes |

## Verification counts

- Source anchors checked: 22
- Missing anchors: 0
- Zero-caller anchors: 0
- lat.md files checked: 10 + root README/CHANGELOG
- Runtime probes: 0 (none permitted in this pass)

## What this pass can and cannot claim

- **Can claim:** existence, registration, export, caller wiring, source-level logic, arithmetic constants, and defects that are provable from source (e.g. a discarding rebuild in `reinstateCertification`, uncalled resolver paths).
- **Cannot claim:** that a fixed-seed dispatcher run succeeds, that the audit draw produces a given outcome for a seed, or that the projected economics realize in a season.
