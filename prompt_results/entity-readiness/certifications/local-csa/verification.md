# Verification

Re-verification on 2026-12-28 against the current `src/` and `lat.md/` tree. **No runtime probe was run** (no operator authorization); every claim in this report is `source-verified` unless marked `committed-artifact` (checked-in tests/catalog) or `historical`.

## Method

1. Read the non-test `lat.md/` documents (including `compliance-trade.md`, `information-programs.md`, `marketing-channels.md`, `events-markets.md`, `finance-night.md`, `scoring.md`, `tool-catalog.md`, `tool-domains.md`, `tools.md`, `tool-plumbing.md`), root `README.md` and `CHANGELOG.md`.
2. Resolved every named source anchor in the current tree (file presence, exported symbol, occurrence count) and traced the live call graph from `TOOL_REGISTRY` → provider schema → availability → handler → engine mutation → Night/sale caller → observation → ledger/NAV → invariants.
3. Cross-checked the catalog data (`certifications.json`, `markets.json`, `sunflower.json`, `corn.json`) and the checked-in tests that exercise the certification surface.
4. Did not modify `src/`, tests, catalogs, configuration or `lat.md/`.

## Fixed scenario (recorded for repeatability, not executed)

| Field | Value |
|---|---|
| Seed | `scenario-crops-only` |
| Ruleset | `realism_v1` |
| Opening scenario | `crops-only-year` (`crops_only` driver; baseAcres corn 20 / soybean 16 / winter_wheat 4; cash 10,000,000c; standard difficulty) |
| Horizon | 365 days / 1,460 ticks (year 0) |
| Runtime evidence | **none** — no dispatcher probe run |

## Source symbol anchors

| Anchor | File present | Symbol present | Exported | Identifier occurrences in `src/` |
|---|---|---|---|---|
| `src/farmbench/engine/certifications.ts#certificationStatus` | yes | yes | yes | 26 |
| `src/farmbench/engine/certifications.ts#certificationUnreachableThisRun` | yes | yes | yes | 11 |
| `src/farmbench/engine/certifications.ts#certificationCoversCrop` | yes | yes | yes | 10 |
| `src/farmbench/engine/certifications.ts#certificationPremiumPct` | yes | yes | yes | 28 |
| `src/farmbench/engine/certifications.ts#certificationRecordsComplete` | yes | yes | yes | 20 |
| `src/farmbench/engine/certifications.ts#resolveCertificationSale` | yes | yes | yes | 18 |
| `src/farmbench/engine/certifications.ts#ORGANIC_TRANSITIONAL_DEFINITION` | yes | yes | yes | 2 |
| `src/farmbench/engine/certifications.ts#certificationPracticeReady` | yes | yes | yes | 5 |
| `src/farmbench/engine/certifications.ts#certificationEvidenceCorroborated` | yes | yes | yes | 3 |
| `src/farmbench/engine/certifications.ts#certificationAuditFires` | yes | yes | yes | 4 |
| `src/farmbench/engine/certifications.ts#auditCertificationsNight` | yes | yes | yes | 3 |
| `src/farmbench/engine/certifications.ts#suspendCertification` | yes | yes | yes | 7 |
| `src/farmbench/engine/certifications.ts#reinstateCertification` | yes | yes | yes | 3 |
| `src/farmbench/engine/observe-views.ts#buildSalesObservationSlices` | yes | yes | yes | 2 |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | yes | 34 |
| `src/farmbench/engine/reputation.ts#regulatorStandingView` | yes | yes | yes | 3 |
| `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | yes | yes | yes | 28 |
| `src/farmbench/engine/programs.ts#fsaEligibility` | yes | yes | yes | 7 |

The earlier placeholder finding that `observe-views.ts#salesView` is unexported was a false positive: `salesView` is a function-local variable fed by the exported `buildSalesObservationSlices`; it is not a cited API.

## Source files cited

- `src/farmbench/engine/certifications.ts`
- `src/farmbench/tools/registry/certification.ts`
- `src/farmbench/tools/registry/compliance.ts`
- `src/farmbench/tools/registry/market-channels.ts`
- `src/farmbench/tools/registry/markets-tool-sell-spot.ts`
- `src/farmbench/tools/registry/markets.ts`
- `src/farmbench/tools/registry/markets-specialty.ts`
- `src/farmbench/tools/registry/logistics.ts`
- `src/farmbench/tools/registry/programs.ts`
- `src/farmbench/engine/observe.ts`
- `src/farmbench/engine/observe-views.ts`
- `src/farmbench/engine/observe-alerts.ts`
- `src/farmbench/engine/reputation.ts`
- `src/farmbench/engine/state/invariants.ts`
- `src/farmbench/engine/state/invariants-extra.ts`
- `src/farmbench/engine/finance/lending-night.ts`
- `src/farmbench/engine/finance-system.ts`
- `src/farmbench/engine/systems.ts`
- `src/farmbench/engine/labour-management.ts`
- `src/farmbench/tools/registry/labor.ts`
- `src/farmbench/catalog/data/certifications/certifications.json`
- `src/farmbench/catalog/data/markets/markets.json`
- `src/farmbench/catalog/data/crops/sunflower.json`
- `src/farmbench/catalog/data/crops/corn.json`

## `lat.md` references checked

| Document | Resolved |
|---|---|
| `lat.md/compliance-trade.md` | yes |
| `lat.md/information-programs.md` | yes |
| `lat.md/marketing-channels.md` | yes |
| `lat.md/events-markets.md` | yes |
| `lat.md/finance-night.md` | yes |
| `lat.md/scoring.md` | yes |
| `lat.md/tool-catalog.md` | yes |
| `lat.md/tool-domains.md` | yes |
| `lat.md/tools.md` | yes |
| `lat.md/tool-plumbing.md` | yes |
| `lat.md/environmental-systems.md` | yes |

Observed documentation drift: the `lat.md` set does not mention `local_csa` or `requires_certification`; the certification terms live only in the catalog and code (LC-06).

## Findings summary

- High: CER-02 (unit-blind premium cap / hidden proration), LC-01 (reinstatement discards records).
- Medium: LC-02 (observation/acres/due-date/next-tool gaps), LC-03 (audit evaluated before the annual record is due).
- Low: CER-12 (boolean outlet gate), LC-04 (wrong notice enabling tool), LC-05 (evidence-free `records_filing` counter), LC-06 (doc/comment drift).
- Resolved and not re-reported: CER-01, CER-04, CER-05, CER-06.
- Runtime probes run: none.
- Zero-caller anchors: none of the named symbols are dead; all have live production callers.

---

## Post-implementation verification (2026-12-31)

Targeted checks only (no full suite, no golden/reference regeneration).

| Command | Result |
|---|---|
| `bun test tests/unit/entity-readiness/local-csa-certification.test.ts` | **9 pass / 0 fail** (new regression suite: CER-02 value cap + sell_direct fields, CER-12 boolean gate, LC-02 acres/due-day/next-tool, LC-04 notice map) |
| `bun test tests/unit/admin-fixes-certification.test.ts` | **9 pass / 0 fail** (updated `certificationOutletMatches(csa, true)` to false and the new proration-basis text) |
| `bun test tests/unit/entity-readiness/contractors-certification-auditor.test.ts` | **28 pass / 0 fail** (CA-04 uses sale value; CA-07 uses the catalog id) |
| `bun test tests/unit/entity-readiness/certifications-grass-fed.test.ts` | **29 pass / 0 fail** (CER-13 reinstatement keeps records; CER-14/15 grace window) |
| `bun test tests/unit/sales-readiness-certification-premium.test.ts` | **8 pass / 0 fail** |
| `bun test tests/unit/engine/labour-verification-apiary.test.ts` | audit-linkage block: **3 pass / 0 fail**; 8 unrelated harness failures elsewhere in this file pre-date this work (`verify_field`, tick-level reserve, chore binding) |
| `bun test tests/unit/engine/enh-slice-25.test.ts` | 8 pass / 3 fail; the 3 failures (`harvest outlook drydown`, `N2 year index rolls`) are in unrelated drydown tests and pre-date this work |
| `bunx tsc --noEmit -p tsconfig.local-csa-check.json` (scoped: touched files + tests) | **exit 0, no diagnostics** |
| `bunx biome check <touched files>` | **0 errors** (19 pre-existing warnings / 1 info) |
| `bun test tests/unit/entity-readiness/local-csa-certification.test.ts tests/unit/entity-readiness/contractors-certification-auditor.test.ts` | **37 pass / 0 fail** (final re-run after the outlet-field parity edits) |
| `bunx lat check` | ran; the only diagnostic touching this report's files is a pre-existing broken link at `lat.md/compliance-trade.md:99` (`sprayer-hygiene.ts#PRODUCT_MODE`); no diagnostic references the new `local-csa-certification` section or the new certification symbols |

### Notes

- `tsconfig.local-csa-check.json` was a temporary scoped tsconfig created for the type check and removed afterwards.
- `tests/unit/engine/labour-verification-apiary.test.ts` has 8 pre-existing failures before this work (`verify_field`, tick-level reserve, chore binding); the 3 certification tests in that file were repaired and pass.
- No runtime fixed-seed 365-day dispatcher probe was executed; the evidence above is targeted unit/registry-level execution.
