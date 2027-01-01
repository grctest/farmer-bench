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

## Post-implementation re-verification (2026-12-31)

After implementing the fixes in the current tree, the following commands were run from the repository root `/workspace/farmer-bench`.

### Targeted test runs

| Command | Result |
|---|---|
| `bun test tests/unit/entity-readiness/organic-transitional-implementation.test.ts` | **9 pass / 0 fail** (new regression suite for OT-01, OT-02, OT-05, OT-08, OT-10, OT-11, OT-11b) |
| `bun test tests/unit/entity-readiness/certifications-organic.test.ts tests/unit/admin-fixes-certification.test.ts` | **24 pass / 0 fail** |
| `bun test tests/unit/entity-readiness/contractors-certification-auditor.test.ts tests/unit/sales-readiness-certification-premium.test.ts` | **36 pass / 0 fail** |
| `bun test tests/unit/agent-readiness-v6-certified-organic-ecosystem-farmer.test.ts` | **21 pass / 0 fail** |
| `bun test tests/unit/entity-readiness/local-csa-certification.test.ts tests/unit/w3-observation.test.ts` | 17 pass / 1 fail — pre-existing, unrelated (`notice enabling tools`) |
| `bun test tests/unit/entity-readiness/certifications-grass-fed.test.ts tests/unit/engine/labour-verification-apiary.test.ts` | 48 pass / 8 fail — pre-existing, unrelated (task hours, labour reserve, night emergency, verify-flow) |
| `bun test tests/unit/engine/enh-slice-09b.test.ts tests/unit/sales-tails-coop.test.ts` | 14 pass / 1 fail — pre-existing, unrelated (`direct standing comes from real delivery outcomes`) |
| `bun test tests/unit/final-finance-certification-programs.test.ts tests/unit/workerfixes-community.test.ts` | 8 pass / 3 fail — pre-existing, unrelated (donation authority / over-cap) |
| `bun test tests/unit/entity-readiness/workers-neighbour-farmer.test.ts tests/unit/engine/markets-certification-contracts.test.ts` | 29 pass / 2 fail — pre-existing, unrelated (spray over-rate, competitor arena) |

### Formatting and types

| Command | Result |
|---|---|
| `bunx biome check --write` on all 12 touched files | 0 errors (21 pre-existing warnings, 1 info) |
| `bun run types` | Terminated by the 120s wall-clock limit — environment-limited; no result claimed |

### New regression coverage

`tests/unit/entity-readiness/organic-transitional-implementation.test.ts` explicitly exercises:

- OT-01: 9% premium paid at `deliver_to_coop`, `trade_with_neighbour` and `settle_negotiated_sale` when records are complete; withheld with `premiumWithheldReason` naming the application and no premium when records are missing.
- OT-05: `sell_spot` and `sell_forage` publish `enrolledAcres`, `certificationSaleUnits`, `certificationAnnualValueCapCents`, `certificationEligibleSaleValueCents` and `premiumWithheldReason`.
- OT-08: a bundle without `organic_transitional` exposes 15 eligible crops (never `*`) in both `get_certifications` and the observation credentials slice.
- OT-10: `apply_certification` schema no longer advertises `answers` or `notes`.
- OT-11: `compile_audit_packet` with a fired draw on an incomplete claim returns `passedApplicationIds: []`, records a `certification_fraud` violation and charges the 50,000¢ fine; a complete claim passes with no fine.
- OT-02: reinstatement preserves dated records and `certificationRecordsComplete` stays true.
- OT-11b: a lapsed suspension in `get_nmp_status` reports `certified` and `log_certification_record`.
