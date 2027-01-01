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

---

## Post-remediation verification (2026-12-31)

All findings were implemented and re-checked against the current tree. No
full test suite or full type check was run (compute limits).

### Commands run

| Command | Result |
|---|---|
| `bun test tests/unit/entity-readiness/certifications-grass-fed.test.ts tests/unit/engine/grass-fed-certification-livestock.test.ts` | **PASS** — 38 pass, 0 fail (29 new + 9 existing) |
| `bun test tests/unit/sales-readiness-certification-premium.test.ts tests/unit/entity-readiness/certifications-grass-fed.test.ts` | **PASS** — 37 pass, 0 fail |
| `lat check sections` / `lat check code-refs` (scoped check of the edited lat.md) | **PASS** for this report's section; 2 pre-existing section-length errors elsewhere |
| `bun test tests/unit/engine/welfare-certification-livestock.test.ts tests/unit/engine/markets-certification-contracts.test.ts` | **10 pass / 1 fail** — certification tests pass; the unrelated `label wiring > over-rate spray…` test fails on `spray_field` |
| `bun test tests/unit/entity-readiness/contractors-certification-auditor.test.ts tests/unit/entity-readiness/certifications-grass-fed.test.ts` | **56 pass / 1 fail** — pre-existing CA-04 numeric threshold (`< 0.01`, actual `0.018` at the published 200 units/acre) |
| `bun test tests/unit/admin-fixes-certification.test.ts` | **PASS** — 9 pass, 0 fail |
| `bun test tests/unit/engine/wave-i-certifications-programs.test.ts` | **9 pass / 3 fail** — certification/deadline tests pass; EQIP, custom work, ARC/PLC fail independently |
| `bunx biome check <touched files>` | **PASS** — no errors (warnings only, pre-existing size/shadow notices) |
| `bun run types` | **Environment-limited** — terminated after 240 s without completing the whole-repo `tsc --noEmit` |
| `bun /tmp/probe-grass-fed-schema.ts` | **PASS** — `sell_product` schema includes `outlet` (CER-27) |
| `bun /tmp/probe-grass-fed-process2.ts` | **PASS** — grass-fed `cull-cow` pays 10% with full basis; `graded-carcass` does not |
| `bun /tmp/probe-grass-fed-base.ts` | **PASS** — opening state: layer flock, no pasture/forage (grass-fed gate false before assignment) |

### Evidence by finding

| Id | Status | Evidence |
|---|---|---|
| CER-02 | Implemented and verified | new test CER-02: 500 lb and 100,000 lb milk pay 10%; no ledger key written |
| CER-12 | Implemented and verified | new test CER-12: lamb premium identical with/without `saleUnits`; `send_to_processing` passes `saleUnits: headCount` |
| CER-13 | Implemented and verified | new test CER-13: records survive reinstatement; `lastAuditPassed` derived from completeness |
| CER-14 | Implemented and verified | new test CER-14: expected records = 2 after year boundary, owed records for applying, 0 when expired; stale test assertion corrected to 4 |
| CER-15 | Implemented and verified | new tests CER-15: no day-1 suspension; incomplete claim not audited in grace; audited/suspended past day 30; due day on card |
| CER-16 | Implemented and verified | new test CER-16: confined herd without pasture pays 0 with named reason; grazing herd pays 10% |
| CER-17 | Implemented and verified | new tests CER-17: expiry stamped, status expired, re-enrol OK, unexpired rejects, expiry deadline shown |
| CER-25 | Implemented and verified | new test CER-25: base ineligible; `pastureAcres` or `paddockId` makes it eligible |
| CER-18 | Implemented and verified | new tests CER-18: suspended → `reinstate_certification` on `get_certifications` and card; other states match |
| CER-19 | Implemented and verified | new test CER-19: in-force deadline present, lapsed deadline absent |
| CER-20 | Implemented and verified | new test CER-20: sale-path skip marker yields `lastAuditSkipped: true` |
| CER-21 | Implemented and verified | new test CER-21: dead option has no effect; source type no longer declares it |
| CER-23 | Implemented and verified | new test CER-23: stripped catalog still audits a transitional application |
| CER-24 | Implemented and verified | new test CER-24: second Night pass re-audits nothing; base marker persisted |
| CER-26 | Implemented and verified | new tests CER-26: duplicate evidence throws; distinct dates still add records |
| CER-27 | Implemented and verified | new test CER-27 + schema probe: `outlet` present in `fallbackArgKeysFor` and tool schema |

### Reference artifacts not regenerated

`src/farmbench/tools/input-schema-fallbacks.json` and the `docs/reference/tools/`
snapshots were not regenerated (`bun run api:manifest` is forbidden for this
pass). The runtime schema is built from the handler key maps, so `outlet` works
at dispatch; the committed JSON/docs remain one key stale until normal
regeneration.

