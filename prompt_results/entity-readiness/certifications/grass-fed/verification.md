# Verification

Generated 2026-12-28 from the current `src/` and `lat.md/` tree for `prompts/plan-prompt/certification-04-grass-fed.md`.

## Fixed parameters (recorded for every claim)

| Parameter | Value |
|---|---|
| Seed | `grass-fed-audit-2026` (fixed; **not** executed) |
| Ruleset | `realism_v1` |
| Opening scenario | canonical `buildStartingState` — 40-ac F-001, 60 layer hens, 10,000,000 c cash, 5,000,000 c operating line |
| Horizon | 365 crop-day horizon, 4 phases/day |
| Runtime probe | **not performed** (no dispatcher probe, no `bun test`, no check chain) |

## Evidence classes used

| Class | Use in this report |
|---|---|
| `source-verified` | every code claim, derived from reading current `src/` files/symbols |
| `committed-artifact` | committed test files and design-doc claims read, not executed |
| `runtime-probed` | none |
| `historical` | only the prompt's "post-remediation" note |

## Prompt-named symbol verification

| Symbol | File | Exported | Live caller / use |
|---|---|---|---|
| `certificationStatus` | `src/farmbench/engine/certifications.ts` | yes | apply/enrolment/status/sale paths via `activeCertifications` |
| `certificationUnreachableThisRun` | `certifications.ts` | yes | `apply_certification`, `get_certifications`, observation |
| `certificationCoversCrop` | `certifications.ts` | yes | `certificationPremiumPct`, `get_certifications`, grass-fed view |
| `certificationPremiumPct` | `certifications.ts` | yes | `resolveCertificationSale` |
| `certificationRecordsComplete` | `certifications.ts` | yes | `resolveCertificationSale`, audit, `get_certifications`, observation views, sale resolver |
| `resolveCertificationSale` | `certifications.ts` | yes | `sell_product`, `process_livestock`, `sell_spot`, `sell_direct`/`market channel`, `settle_elevator`, specialty settlement |
| `ORGANIC_TRANSITIONAL_DEFINITION` | `certifications.ts` | yes | `certificationsWithTransitional` fallback (catalog also carries it) |
| `certificationLowDriftTicketRecorded` | `certifications.ts` | yes | `certificationPracticeReady` (pollinator branch) |
| `certificationHabitatWorkRecorded` | `certifications.ts` | yes | `certificationPracticeReady` (pollinator branch) |
| `POLLINATOR_LOW_DRIFT_MIN_BUFFER_M` | `certifications.ts` | yes | `certificationLowDriftTicketRecorded` |
| `fsaEligibility` | `src/farmbench/engine/programs.ts` | yes | `fsaEligibilityForState` → `get_programs`, `fsaPaymentReadout`; `registry/programs.ts` |
| `arcPaymentCents` | `programs.ts` | yes | `fsa.ts#fsaPaymentReadout`; `programs.ts#postFsaArcPlc` |
| `crpEnrollmentEffects` | `programs.ts` | yes | `registry/leases.ts` (enrolment readout) |
| `allocateExtendedPrograms` | `programs.ts` | yes | **no production caller** (public barrel only) — out-of-scope program helper |
| `postFsaArcPlc` | `programs.ts` | yes | `lending-night.ts#settlementSweepsNight` |
| `buildObservation` | `src/farmbench/engine/observe.ts` | yes | dispatcher observation builder |
| `assertStateInvariants` | `src/farmbench/engine/state/invariants.ts` | yes | `tick.ts`, facade, scheduler, persistence |
| `certificationToolEntries` | `src/farmbench/tools/registry/certification.ts` | yes | assembled into `TOOL_REGISTRY` |
| `programsToolEntries` | `src/farmbench/tools/registry/programs.ts` | yes | assembled into `TOOL_REGISTRY` |
| `regulatorStandingView` | `src/farmbench/engine/reputation.ts` | yes | observation tail (`buildObservationTail`) |

## Source files cited

- `src/farmbench/engine/certifications.ts` — present
- `src/farmbench/engine/observe-views.ts` — present
- `src/farmbench/engine/observe.ts` — present
- `src/farmbench/engine/observe-alerts.ts` — present
- `src/farmbench/engine/scoring.ts` — present
- `src/farmbench/engine/programs.ts` — present
- `src/farmbench/engine/labour-management.ts` — present
- `src/farmbench/engine/finance/lending-night.ts` — present
- `src/farmbench/engine/reputation.ts` — present
- `src/farmbench/engine/state/invariants.ts` / `invariants-extra.ts` — present
- `src/farmbench/tools/registry.ts` — present
- `src/farmbench/tools/registry/certification.ts` — present
- `src/farmbench/tools/registry/compliance.ts` — present
- `src/farmbench/tools/registry/programs.ts` — present
- `src/farmbench/tools/registry/markets.ts` / `markets-tool-sell-spot.ts` / `market-channels.ts` / `markets-specialty.ts` / `logistics.ts` — present
- `src/farmbench/tools/livestock/registry-livestock-sales.ts` — present
- `src/farmbench/catalog/data/certifications/certifications.json` — present
- `src/farmbench/catalog/data/products/livestock.json` — present

## lat.md references resolved

| Reference | Resolved |
|---|---|
| `lat.md/tool-catalog.md` | yes |
| `lat.md/tool-plumbing.md` | yes |
| `lat.md/tools.md` | yes |
| `lat.md/tool-domains.md` | yes |
| `lat.md/compliance-trade.md` | yes |
| `lat.md/information-programs.md` | yes |
| `lat.md/marketing-channels.md` | yes |
| `lat.md/events-markets.md` | yes |
| `lat.md/finance-night.md` | yes |
| `lat.md/scoring.md` | yes |
| `README.md` / `CHANGELOG.md` | yes |

## Committed-artifact checks (read, not executed)

| Artifact | What it claims | Disposition |
|---|---|---|
| `tests/unit/engine/grass-fed-certification-livestock.test.ts` | grass-fed covers four ruminant products, not feed grain; processor product sale pays 10% "despite sale volume"; `prorationBasis` contains `'not acreage-prorated'`; a donation outlet pays no premium | Stale relative to current `#resolveCertificationSale` (it now caps and uses a different string) → CER-02. The donation test calls the handler directly; the dispatcher schema lacks `outlet` → CER-27 |
| `tests/unit/engine/wave-i-certifications-programs.test.ts` | organic transitional is reachable; sale without records pays no premium and surfaces the gap; `auditCertificationsNight` writes `certification_audited:` markers | Consistent with current source |
| `tests/unit/engine/markets-certification-contracts.test.ts` | transition gates premium; recordless claim caught by a seeded audit loses premium and suspends | Consistent with current source |
| `lat.md/compliance-trade.md` (Certifications) | clock-derived status, one `resolveCertificationSale` for every path, transitional profile reachable | Consistent |
| `lat.md/information-programs.md` (Programs) | certification records are the typed multi-year case (`startedAt`, `certifiedAt`, `expiresAt`) | Consistent; `expiresAt` never written → CER-17 |

## What was not verified

- No fixed-seed dispatcher run, no `bun test`, no full check chain, and no live model provider. All claims about successful execution are **not** runtime-probed.
- The absolute economic result of one 365-day grass-fed playthrough is not measured; only source arithmetic bounds are reported.
- The committed test that expects `'not acreage-prorated'` was not executed and could not be confirmed as passing/failing at runtime (source reading indicates it would fail against the current string).

## Verification summary

- Prompt-named source symbols: 21 checked, 0 missing, 0 unexported.
- Cited source files: present.
- lat.md references: 11 checked, 0 unresolved.
- Committed-artifact discrepancies: 1 (stale grass-fed proration expectation, CER-02).
- Zero-caller helper: 1 (`allocateExtendedPrograms`), explicitly out of scope for this entity.
- Evidence classes: `source-verified` + `committed-artifact`; `runtime-probed` none.
- Overall verdict recorded in [README.md](README.md): **Partially functional** (source-verified; runtime not re-probed).
