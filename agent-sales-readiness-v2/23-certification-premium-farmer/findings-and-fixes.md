# Findings and fixes — certification-premium farmer

Severity-ranked findings from an original, source-verified audit of the certification-to-price loop against the current tree. Every section-4 symbol was opened in source and its callers traced across `src/` and `tests/`; the suspected dead seam, dispatcher routes, caller-price rejection, settlement into cash/NAV/buyer standing and nightly wiring were all checked. The single fixed-seed probe was blocked by shared-mount EIO; no live model provider was used. Cross-references point to the stage documents in this folder.

## Summary table

| ID | Severity | Finding | Stage |
|---|---|---|---|
| F-01 | **High** | Failed audit is effectively permanent: 365-day suspension plus `ALREADY_ENROLLED` blocks re-application. | 6, 7 |
| F-02 | Medium-High | Nightly certification audit hook has no production caller; failure requires an explicit tool or a sale-time roll. | 6 |
| F-03 | Medium | `sell_spot` fallback schema advertises `priceCents`, which the handler rejects. | 5 |
| F-04 | Medium | Certification never reaches buyer standing or reputation; decertification costs no terms. | 7 |
| F-05 | Medium | No dispatcher regression or counterfactual pins premium-to-cash and apply→audit→sale. | 8 |
| F-06 | Low | Public `certificationPremiumPct` default ignores records/audit while the resolver gates them. | 4 |
| F-07 | Low | `ORGANIC_TRANSITIONAL_DEFINITION` is a fallback-only duplicate of the catalog definition. | 3 |
| F-08 | Info (works) | Verified: real application fee, reachable transitional status, premium to cash, fraud/revocation, channel gate, caller-price rejection, observation slice. | all |
| F-09 | Info | Fixed-seed probe unreproducible (shared-mount EIO); no result fabricated. | all |

---

## F-01 — High — failed audit revocation is permanent within a run

- **Evidence:** `suspendCertification` defaults `suspensionDays = 365` and computes `suspendedUntilDay/YearIndex` (`src/farmbench/engine/certifications.ts:395-417`); `certificationStatus` keeps returning `suspended` while the clock is inside that window (`:63-89`) and `activeCertifications` skips it (`:137-160`). `apply_certification` returns `ALREADY_ENROLLED` for any application whose status is not `expired` (`src/farmbench/tools/registry/certification.ts:66-80`), and `createCertificationApplication` never writes an early `expiresAt`. `get_certifications` (`:217-284`) does not publish `suspendedUntilDay`/`daysUntilReinstatement`. [[lat.md/compliance-trade#Certifications]]
- **Effect:** premium removal works, but the persona cannot recover the premium after one failed audit in a 365-day run — the "maintain compliance" loop has no second chance, and the agent cannot even see when it would recover.
- **Fix:** allow re-enrollment from `suspended` (or add a paid `reinstate_certification` tool) with a published shorter suspension; echo `suspendedUntilDay/YearIndex` and `daysUntilReinstatement` in `get_certifications`; add a dispatcher test that fails an audit, verifies premium 0, reinstates, and verifies the premium returns.

## F-02 — Medium-High — nightly certification audit hook is dead

- **Evidence:** `auditCertificationsNight` and `certificationNightAuditKey` (`src/farmbench/engine/certifications.ts:263-324`) are referenced only by `tests/unit/engine/wave-i-certifications-programs.test.ts:102`. The canonical system set (`src/farmbench/engine/tick.ts#CANONICAL_SYSTEM_ORDER`, `src/farmbench/engine/systems.ts`) never imports them. Live failure surfaces are the seeded sale-time draw (`certifications.ts:489-509`) and `compile_audit_packet` → `applyCertificationInspection` (`src/farmbench/tools/registry/labor.ts:1288-1306`, `src/farmbench/engine/labour-management.ts:422`). [[lat.md/simulation#Tick ordering]]
- **Effect:** an agent that relies on a nightly audit to catch a record gap sees nothing; audit failure requires an explicit tool call or a seeded roll at sale time that cannot be scheduled.
- **Fix:** wire `auditCertificationsNight` into the shared night domain pass in `src/farmbench/engine/labor-system.ts#runNightDomainPasses` using the same `recordViolation` used by the sale path, or delete it and document `compile_audit_packet` as the sole deterministic audit tool. [[lat.md/machinery-labor#Labor]]

## F-03 — Medium — `sell_spot` schema advertises a rejected argument

- **Evidence:** `src/farmbench/tools/input-schema-fallbacks.json` lists `priceCents` in the generated `sell_spot` keys, while `attemptedSpotPriceArgs` causes an `INVALID_SALE` with `CALLER_PRICING_IGNORED` for any price-like argument (`src/farmbench/tools/registry/markets-tool-sell-spot.ts:132-144`). Dispatcher validation is broader than the provider schema (`src/farmbench/tools/registry.ts:240-253,300-309`), so hand-crafted calls work but schema-following calls can be rejected.
- **Effect:** a provider-driven agent trusting the advertised schema can waste rounds on a guaranteed rejection or believe caller marking is supported. [[lat.md/tool-domains#Schema fallbacks]]
- **Fix:** remove price keys from the `sell_spot` fallback entry while keeping the handler guard, and validate with `src/farmbench/runner/tool-validation.ts#validateToolArgs`.

## F-04 — Medium — certification does not reach buyer standing

- **Evidence:** `src/farmbench/engine/reputation.ts` and `community.ts` contain no certification references; standing changes come only from `directStandingDelta`/`deliveryWindowStandingDelta` (`src/farmbench/tools/registry/market-channels.ts#marketChannelsToolEntries`, `src/farmbench/tools/registry/markets.ts`) and `recordSaleReputation`, which prices sale history only (`src/farmbench/engine/reputation.ts#recordSaleReputation`, used in `market-sale-paths.ts#settledLotPriceCents:123-137`). [[lat.md/community-welfare#Counterparty reputation]]
- **Effect:** the certificate multiplies price but earns no better terms, and decertification does not dock standing — one of the settlement destinations the brief asks about is a no-op for this mechanic.
- **Fix:** add a small `certificationStandingDelta` for record-complete certified sales and a negative delta on a failed audit, applied next to `directStandingDelta` in `sell_direct` and in `applyCertificationInspection`; cover with a regression test.

## F-05 — Medium — no dispatcher regression pins the premium-to-cash loop

- **Evidence:** tests exercise `certificationPremiumPct`/`resolveCertificationSale` (`tests/unit/engine/markets-certification-contracts.test.ts:145-218`) and inspection suspension (`tests/unit/engine/labour-verification-apiary.test.ts:714-812`), but no test calls `invokeTool(session,'sell_spot',...)` with an active certificate and asserts a `cashCents` delta; `tests/unit/tools/p0-specialty-gates-integrity.test.ts:296-350` compares helper and resolver outputs, not a dispatched sale. [[lat.md/validity-evidence#Automated evidence assembly]]
- **Effect:** regressions in the premium multiplication (`markets-tool-sell-spot.ts:436`) or its cash posting would not be caught by certification tests, and the apply→sell→audit loop is not pinned end-to-end.
- **Fix:** add a seeded integration test comparing `sell_spot` cash with and without a filed `organic_transitional` certificate, plus an unfiled audit-failure arm asserting premium 0 and a suspended application.

## F-06 — Low — public premium helper ignores records by default

- **Evidence:** `certificationPremiumPct` returns `definition.premium_pct` for any active certificate covering the crop unless `options.requireRecords === true` (`certifications.ts:166-189`); `resolveCertificationSale` passes that flag at `:474-480`, but the helper is also exported at `src/farmbench/public/engine.ts:357` and `src/farmbench/public/engine-finance.ts:14` without it.
- **Effect:** margin planning through the public API overstates revenue precisely when records are missing — the greenwashing case the persona is supposed to avoid.
- **Fix:** default `requireRecords` to true (or delete the helper from the public barrels) and add a test that helper and settled sale agree for both a filed and unfiled claim.

## F-07 — Low — fallback-only duplicate of the transitional definition

- **Evidence:** `ORGANIC_TRANSITIONAL_DEFINITION` (`certifications.ts:23-35`) is referenced in production only by `certificationsWithTransitional` (`:106-116`), which is called from `definitionsFrom` (`src/farmbench/tools/registry/certification.ts:27-33`). The shipped catalog already contains `organic_transitional` (`src/farmbench/catalog/data/certifications/certifications.json`), so the append never fires in a dispatcher run.
- **Effect:** two definitions of the same program can drift (premium, audit probability, fee, record requirement) with no invariant keeping them equal; the constant gives a false impression of being the live source.
- **Fix:** delete the constant and load the catalog entry, or add an invariant test asserting the constant equals the catalog definition field by field. [[lat.md/catalog-domains]]

## F-08 — Info (verified working, no fix required)

- `apply_certification` is registered once (`src/farmbench/tools/registry/certification.ts:37-160`; `src/farmbench/tools/registry.ts`), charges a real ledger fee and mutates `extendedSystems.certifications` (`:97-142`).
- `organic_transitional` is a 0-year catalog profile, immediately `certified` via `createCertificationApplication` (`certifications.ts:335-392`), and honored by all live sale paths: `sell_spot` (`markets-tool-sell-spot.ts:275-284`), `sell_direct` (`market-channels.ts:559`) and `sellLivestockProduct` (`registry-livestock-sales.ts:443-452`).
- `resolveCertificationSale` applies the premium to `effectivePrice` (`markets-tool-sell-spot.ts:436`), which is posted to `cash` by the sale ledger, and a caught fraud suspends/zeroes it (`certifications.ts:489-511`). `food_hub` access is genuinely gated (`market-channels.ts#marketChannelsToolEntries`).
- `buildObservation` now publishes `credentials.certifications` (`observe.ts:691-699`, `observe-views.ts:602-612`) and certification expiry/reinstatement deadlines (`observe-alerts.ts:417-433`); caller prices are rejected on all sale routes. [[lat.md/compliance-trade#Certifications]]

## F-09 — Info — fixed-seed runtime probe unavailable (no result fabricated)

- **Evidence:** `./node_modules/.bin/bun run farmbench run --driver scripted_farm_year --seed 1` exited 1 with `error: EIO reading "/workspace/farmer-bench/src/farmbench/cli/commands/archive-run.ts"`; three `--seed 1` noop retries failed with EIO on `report.ts`/`verify-run.ts`. The shared brief documents the same 9p-mount failure mode. No live model provider was invoked.
- **Effect:** no seeded cash delta, audit roll or channel result was observed; all findings rest on source and committed artifacts.
- **Fix:** restore stable filesystem reads, re-run the seed-1 probe and attach a transcript showing an active-certificate sale out-cashing an uncertified one and a failed audit zeroing the premium. [[lat.md/validity#Publication gates]]

## Resolved since v1

- **v1 F-01 (`certificationPremiumPct` had no production caller):** current `resolveCertificationSale` calls it at `src/farmbench/engine/certifications.ts:468,474`; the sale-path locals are assignments from `certificationOutcome.premiumPct`.
- **v1 F-02 (no certification view in `buildObservation`):** `SalesObservation.credentials.certifications` (`src/farmbench/engine/observe.ts:691-699`) is populated at `src/farmbench/engine/observe-views.ts:602-612`; deadlines carry enabling tools at `src/farmbench/engine/observe-alerts.ts:417-433`.
- **v1 F-05 (public helper ignored records):** the resolver now calls with `{requireRecords:true}` at `certifications.ts:474-480`; residual public-API issue is F-06.
- **v1 F-11 (doc/artifact drift):** `lat.md/validity-evidence.md:11` matches `docs/reference/scripted-year-baseline.json` (seed 1 unprofitable at −470,673).
- **v1 F-08 partial:** `docs/reference/scripted-year-baseline.json:176-208` now has a `certification_welfare_sale` mechanic scenario; the missing audit-failure arm is F-05.

## Recommended fix order

1. **F-01, F-02** — make audit failure finite and recoverable and wire the nightly hook; the persona's compliance loop cannot function otherwise.
2. **F-03** — align the `sell_spot` schema with its handler so schema-following agents are not rejected.
3. **F-04, F-05** — give certification a standing effect and pin the premium-to-cash loop with a dispatcher regression.
4. **F-06, F-07** — collapse the two premium APIs and remove the duplicate definition.
5. **F-09** — restore fixed-seed runtime and publish the certified-vs-decertified transcript; F-08 needs no code change.
