# Findings and fixes — certification-premium farmer

Severity-ranked findings from a source-verified audit of the certification-to-price loop. Every section-4 symbol was opened in source and its callers traced across `src/` and `tests/`; the suspected dead seam, dispatcher routes, caller-price rejection, work-order binding, settlement into cash/receivables/NAV/buyer standing, and simulation systems were all checked. The one fixed-seed probe failed before emitting a result (`Canonical JSON does not allow values of type undefined`), so no runtime value is claimed; profit evidence rests on the committed `docs/reference/scripted-year-baseline.json`. Cross-references point to the stage documents in this folder.

## Summary table

| ID | Severity | Finding | Stage |
|---|---|---|---|
| F-01 | **High** | `certificationPremiumPct` has no production caller; the live premium comes from `resolveCertificationSale`. | 4 |
| F-02 | **High** | `buildObservation` carries no certification status, transition, records or premium-channel view. | 1 |
| F-03 | **High** | A failed audit is effectively permanent: 365-day suspension plus `ALREADY_ENROLLED` blocks re-application. | 6 |
| F-04 | Medium-High | `auditCertificationsNight` nightly audit hook is test-only; no automatic audit runs. | 6 |
| F-05 | Medium | The public `certificationPremiumPct` ignores records/audit and overstates realizable premium. | 4 |
| F-06 | Medium | `sell_spot` fallback schema advertises `priceCents`, which the handler rejects. | 5 |
| F-07 | Medium | Certification never reaches buyer standing or reputation. | 7 |
| F-08 | **High** | No certified full-season driver or counterfactual artifact; the published profitable year never applies certification. | 8 |
| F-09 | Info | Fixed-seed probe unavailable: canonical-JSON `TypeError` before any seed result (also documented EIO injection). | 8 |
| F-10 | Info (works) | Verified real mechanics: application fee, reachable transitional status, premium to cash/NAV, audit removal, channel gate, caller-price rejection. | all |
| F-11 | Low | Documentation drift: baselines described as unprofitable though committed JSON is profitable; organic reachability misstated. | 3, 8 |
| F-12 | Medium | No dispatcher regression test pins the premium-to-cash delta or the apply→audit→sale loop. | 8 |
| F-13 | Low | `ORGANIC_TRANSITIONAL_DEFINITION` is a fallback-only duplicate of the catalog definition. | 3 |

---

## F-01 — High — `certificationPremiumPct` has no live production caller

- **Evidence:** `certificationPremiumPct` (`src/farmbench/engine/certifications.ts:165-181`) call trace: its own definition, `tests/unit/engine/markets-certification-contracts.test.ts:158`, `tests/unit/engine/labour-verification-apiary.test.ts:775,795`. The sale paths' identically named locals are assignments from `certificationOutcome.premiumPct` (`src/farmbench/tools/registry/markets.ts:326`, `src/farmbench/tools/livestock/registry-livestock-sales.ts:360`), not calls. [[lat.md/compliance-trade#Certifications]]
- **Effect:** The documented "best active rate" helper is advisory/dead. A reader of [[lat.md/compliance-trade#Certifications]] would conclude it drives the premium, but the real rate comes from `resolveCertificationSale`. The premium itself is not lost, so this is a misleading API rather than a broken sale.
- **Fix:** Make `resolveCertificationSale` call the helper as the single rate source (with the records/audit gate applied there), or remove the helper from `src/farmbench/public/engine.ts:361` and `src/farmbench/public/engine-finance.ts:14`. Rename the sale-path locals to `settledPremiumPct` so greps are unambiguous.

## F-02 — High — no certification view in `buildObservation`

- **Evidence:** `Observation` (`src/farmbench/engine/observe.ts:444-609`) has no certification/premium-channel slice; `buildObservation` (`:667-707`) emits fields, herds, finance and alerts. The only certification data is `certification_expiry`/`certification_reinstatement` deadlines from `namedDeadlines` (`:1761-1783`), pushed without an `enablingTool` (`:1693-1709`). `get_certifications` (`src/farmbench/tools/registry/certification.ts:208-287`) holds the missing data but must be called explicitly. [[lat.md/tools#Observations]] [[lat.md/tool-domains#Schema fallbacks]]
- **Effect:** An agent driving the season from observations cannot see status, transition stage, `recordsComplete`, active premium or which channel a certificate unlocks before committing to a sale.
- **Fix:** Add a `certifications` slice and a `premiumChannels` hint to `Observation`, populate from `activeCertifications`/`certificationStatus`/`certificationRecordsComplete` and `markets.json#requires_certification`, and attach `enablingTool:'sell_direct'` to the channel hint and `apply_certification`/`log_certification_record` to the certification deadlines.

## F-03 — High — failed-audit revocation is permanent within a run

- **Evidence:** `suspendCertification` defaults `suspensionDays = 365` and writes `suspendedUntilDay/YearIndex` (`src/farmbench/engine/certifications.ts:387-409`); `certificationStatus` keeps returning `suspended` inside that window (`:67-75`) and `activeCertifications` skips it (`:153-155`). `apply_certification` returns `ALREADY_ENROLLED` for any non-expired application with the same id (`src/farmbench/tools/registry/certification.ts:66-80`), and `createCertificationApplication` never sets `expiresAt` (`:345-362`). The `certification_reinstatement` deadline lands ~1 year out (`src/farmbench/engine/observe.ts:1774-1781`).
- **Effect:** Premium removal works, but the persona cannot recover the premium after one failed audit in a 365-day run — the "maintain compliance" loop has no second chance.
- **Fix:** Permit re-enrollment from `suspended` (or add `reinstate_certification`) with a published shorter suspension; echo `suspendedUntilDay/YearIndex` and `daysUntilReinstatement` in `get_certifications`; add a dispatcher test that fails an audit, verifies premium 0, reinstates and verifies the premium returns.

## F-04 — Medium-High — nightly certification audit hook is dead

- **Evidence:** `auditCertificationsNight`/`certificationNightAuditKey` (`src/farmbench/engine/certifications.ts:236-324`) call trace: only `tests/unit/engine/wave-i-certifications-programs.test.ts:102`. The standard system set (`src/farmbench/engine/tick.ts:18`, `src/farmbench/engine/systems.ts`) never imports it. Live failure surfaces are the sale-time draw (`:468-488`) and `compile_audit_packet` → `applyCertificationInspection` (`src/farmbench/tools/registry/labor.ts:1288-1348`; `src/farmbench/engine/labour-management.ts:420-464`).
- **Effect:** An agent that relies on a nightly audit to catch a record gap sees nothing; audit failure requires an explicit tool call or a seeded sale-time roll the agent cannot schedule.
- **Fix:** Wire the hook into the night finance/scheduler pass with a shared `recordViolation`, or delete it and document `compile_audit_packet` as the sole deterministic audit tool in [[lat.md/compliance-trade#Certifications]].

## F-05 — Medium — public premium helper ignores fraud and records

- **Evidence:** `certificationPremiumPct` returns `definition.premium_pct` for any active, crop-covering certificate (`src/farmbench/engine/certifications.ts:171-180`) without calling `certificationRecordsComplete`; `resolveCertificationSale` returns 0 on a caught fraud (`:491`). The helper is exported at `src/farmbench/public/engine.ts:361` and `src/farmbench/public/engine-finance.ts:14`.
- **Effect:** Margin planning through the public API overstates revenue precisely when records are missing — the greenwashing case the persona is supposed to avoid.
- **Fix:** Delegate the helper to the resolver's completeness/audit gate (or delete it), and add a test that the helper and a settled sale agree on premium for both a filed and an unfiled claim.

## F-06 — Medium — `sell_spot` fallback schema advertises a rejected argument

- **Evidence:** `src/farmbench/tools/input-schema-fallbacks.json` (`tools.sell_spot`) includes `priceCents` in its generated keys, while the handler rejects `input['priceCents'] !== undefined` with `INVALID_SALE` (`src/farmbench/tools/registry/markets.ts:185-194`). The rejection itself is correct and should stay. [[lat.md/tool-domains#Schema fallbacks]]
- **Effect:** A provider-driven agent trusting the advertised schema can waste rounds on a call that is guaranteed to be rejected, or believe caller marking is supported.
- **Fix:** Remove those keys from the `sell_spot` fallback entry (or document the rejection in the tool description) while keeping the handler guard. Validate with `validateToolArgs` (`src/farmbench/runner/tool-validation.ts:42`).

## F-07 — Medium — certification does not reach buyer standing or reputation

- **Evidence:** `src/farmbench/engine/reputation.ts` and `community.ts` contain no certification references (caller trace). Standing is changed only by `directStandingDelta`/`deliveryWindowStandingDelta` in `src/farmbench/tools/registry/market-channels.ts:588-612` and `src/farmbench/tools/registry/markets.ts:632-652`; `reputationPriceMultiplier` (`src/farmbench/engine/reputation.ts:61`, used at `src/farmbench/engine/market-sale-paths.ts:129`) prices sale history only. [[lat.md/community-welfare#Counterparty reputation]]
- **Effect:** The certificate multiplies price but earns no better terms, and decertification does not dock standing — one of the settlement destinations the audit brief asks about is a no-op for this mechanic.
- **Fix:** Add a small `certificationStandingDelta` for record-complete certified sales and a negative delta on failed audits, applied in `sell_direct` next to `directStandingDelta` and in `applyCertificationInspection`; cover it with a regression test.

## F-08 — High — no certified full-year evidence or counterfactual

- **Evidence:** `src/farmbench/runner/scripted.ts` has no certification tool call (only `sell_spot` at `:604`), and `docs/reference/scripted-year-baseline.json:14-44` therefore reports a profitable but uncertified year (seed 1 profit 435,967 cents). No `certification_premium` driver/scenario or certified-vs-decertified counterfactual exists.
- **Effect:** The committed artifact cannot show that the premium lands in cash/NAV over 365 days; the persona's whole edge is unverified at the season level even though the unit-level wiring is real.
- **Fix:** Add a driver that enrolls `organic_transitional`, files two records, sells a graded lot, and runs an audit-failure arm; publish both arms' `profitCents`/`finalHash` in a committed artifact and wire a V-gate check. [[lat.md/validity-evidence#Baselines]]

## F-09 — Info — fixed-seed probe unavailable (runtime unreproducible)

- **Evidence:** One attempt of `/workspace/.tools/bun run scripts/reference-year.ts` exited 1 with `TypeError: Canonical JSON does not allow values of type undefined` at `src/farmbench/core/canonical.ts:89-92`, from `scripts/reference-year-common.ts:38` → `runScriptedFarmYears` → `snapshot` (`src/farmbench/runner/scripted.ts:782`), before any seed result was printed. The brief additionally documents intermittent `EIO reading .../src/farmbench/core/rng.ts` on the shared mount. No live model provider was invoked.
- **Effect:** No seeded cash delta, audit roll or channel result could be observed; all findings rest on source and committed artifacts. This is an environment/runtime limitation, not a claimed gameplay result.
- **Fix:** Locate and normalize the `undefined` state seam before `snapshot` so `reference:year` completes, then re-run `--seed 1` and replace artifact-only claims with the observed result. Keep recording probe availability explicitly in future audits.

## F-10 — Info (verified working, no fix required)

- `apply_certification` is registered once (`src/farmbench/tools/registry/certification.ts:37-160`; `src/farmbench/tools/registry.ts:146`), charges a real ledger fee and mutates `extendedSystems.certifications` (`:103-142`). [[lat.md/tool-catalog#Info, compliance, and systems]]
- `organic_transitional` is a 0-year catalog profile (`src/farmbench/catalog/data/certifications/certifications.json:17-29`), immediately `certified` via `createCertificationApplication` (`src/farmbench/engine/certifications.ts:342-362`) and honored by all three sale paths' catalog definitions (`src/farmbench/tools/registry/markets.ts:315-324`; `market-channels.ts:271-272,509-516`; `registry-livestock-sales.ts:350-357`).
- `resolveCertificationSale` is wired to `sell_spot`, `sell_direct` and the livestock sale tool, and its premium is multiplied into `effectivePrice` (`src/farmbench/tools/registry/markets.ts:474-480`), posted to cash by `sellSpotLot` (`src/farmbench/engine/markets.ts:376-502`) and included in NAV (`src/farmbench/engine/scoring.ts:357-381`). [[lat.md/events-markets#Markets and prices]]
- Caller prices are rejected (`src/farmbench/tools/registry/markets.ts:185-194`); a failed inspection suspends and zeroes the premium (`src/farmbench/engine/labour-management.ts:420-464`; `certifications.ts:479-491`); `food_hub` access is genuinely gated (`src/farmbench/tools/registry/market-channels.ts:271-294`); fraud fines run at night (`src/farmbench/engine/finance/compliance-night.ts:40-90`, wired at `src/farmbench/engine/finance-system.ts:110`).
- Work-order binding is real for crop work (`src/farmbench/tools/registry-work-orders.ts:1452-1483`) but irrelevant to these direct sale tools; the 1460-tick four-phase clock is enforced (`src/farmbench/engine/clock.ts:20`; `src/farmbench/core/calendar.ts:4-8`). [[lat.md/simulation#Phase clock]]

## F-11 — Low — documentation drift about baselines and organic reachability

- **Evidence:** `[[lat.md/validity-evidence#Baselines]]` states the regenerated reference is "unprofitable on all three seeds" and `README.md:3` says "not reliably profitable across fixed seeds", but `docs/reference/scripted-year-baseline.json:20-42` marks all three seeds `profitable:true`. `[[lat.md/agent-readiness#Certified and ecosystem-services farmer]]` says organic's 3-year transition cannot reach certified in one run without noting the 0-year `organic_transitional` profile at `src/farmbench/catalog/data/certifications/certifications.json:17-29`.
- **Effect:** An agent reading the docs would expect an unprofitable, unreachable-certification world and mis-calibrate the strategy; auditors may distrust the committed artifact.
- **Fix:** Reconcile the prose with the artifact and the catalog: state all three seeds are currently profitable but uncertified, and that `organic_transitional` is reachable at 0 years while `organic` is not.

## F-12 — Medium — no dispatcher regression for premium-to-cash

- **Evidence:** Tests cover `certificationPremiumPct` and `resolveCertificationSale` (`tests/unit/engine/markets-certification-contracts.test.ts:145-218`) and inspection suspension (`tests/unit/engine/labour-verification-apiary.test.ts:714-812`), but no test calls `invokeTool(session,'sell_spot',...)` with an active certificate and asserts a `cashCents` delta. The apply→sell→audit full loop is not pinned anywhere.
- **Effect:** Regressions in the premium multiplication (`src/farmbench/tools/registry/markets.ts:474-480`) or in `sellSpotLot` cash posting would not be caught by certification tests.
- **Fix:** Add a seeded integration test comparing `sell_spot` cash with and without a filed `organic_transitional` certificate, plus an unfiled audit-failure arm asserting premium 0 and a `suspended` application. [[lat.md/validity#Calibration and performance]]

## F-13 — Low — fallback-only duplicate of the transitional definition

- **Evidence:** `ORGANIC_TRANSITIONAL_DEFINITION` (`src/farmbench/engine/certifications.ts:22-34`) is referenced in production only by `certificationsWithTransitional` (`:105-115`), which is called from `definitionsFrom` (`src/farmbench/tools/registry/certification.ts:27-33`). The shipped catalog already contains `organic_transitional` (`src/farmbench/catalog/data/certifications/certifications.json:17-29`), so the append never fires in a dispatcher run.
- **Effect:** Two definitions of the same program can drift (premium, audit probability, fee, record requirement) with no test keeping them equal; the constant gives a false impression of being the live source.
- **Fix:** Delete the constant and have `certificationsWithTransitional` load the catalog entry, or add an invariant test asserting the constant equals the catalog definition on every field.

## Recommended fix order

1. **F-09** — fix the canonical-JSON `undefined` crash so a `--seed 1` probe can run; without runtime, every later verification is source-only.
2. **F-01, F-05** — collapse the two premium APIs into one audit-aware rate source used by `resolveCertificationSale`.
3. **F-03, F-04** — make audit failure reachable, finite and recoverable: wire the nightly hook, shorten/expose suspension, and allow reinstatement.
4. **F-02** — publish certification status, transition, records and premium channels in `buildObservation` so the agent can perceive the loop before selling.
5. **F-06, F-07** — align the fallback schema with the handler and give certification a real buyer-standing effect.
6. **F-08, F-12** — add the certified vs decertified full-year driver, artifact and dispatcher regression test.
7. **F-11, F-13** — reconcile the docs with the committed artifact and remove the duplicate definition.
