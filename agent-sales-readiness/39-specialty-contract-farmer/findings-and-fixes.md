# Findings and fixes — specialty contract farmer

Severity-ranked findings from a source-verified audit of the specialty-programme sales loop. Every section-4 symbol was opened in source and its callers traced across `src/` and `tests/`; dispatcher routes, registry schemas, work-order binding, settlement postings, NAV and buyer standing were checked separately. One fixed-seed probe was attempted and failed before reaching a specialty call, so no runtime result is claimed. Cross-references point to the stage documents in this folder.

## Summary table

| ID | Severity | Finding | Stage |
|---|---|---|---|
| F-01 | **Critical** | Unbound settlement honours forged `passedSpec` and caller IP premium; documents/identity gates skipped entirely. | 1, 4, 5, 6 |
| F-02 | **Critical** | Negative caller `discountCents` inflates posted cash via `contractSettlementCents` and `Math.max`. | 4, 5 |
| F-03 | **High** | Isolation gate fails open: state derivation defaults distance to the required value; no producer writes real isolation evidence. | 1, 3 |
| F-04 | Medium-High | Document gate is an optional string-completeness check with no link to physical evidence. | 1, 3, 5 |
| F-05 | Medium-High | Failed identity gates downgrade price (40c/bu) but never block the sale; non-conforming lots still post cash. | 3, 5 |
| F-06 | Medium-High | IP premium is caller-supplied up to a cap, never engine-derived from `SPECIALTY_PROGRAMME_TERMS`. | 2, 5 |
| F-07 | Medium | `sign_specialty_contract` provider schema omits `programmeId`/`programme`/`program` required by its handler. | 6 |
| F-08 | Medium | Observation/`get_profit_levers` expose only the terminal sale lever, not sign/file/sample enabling tools. | 1, 6 |
| F-09 | Medium | `contaminationDowngrade` result is cosmetic; price uses `lot.grade`, so downgrade never reaches cash. | 4, 5, 8 |
| F-10 | Medium | Specialty settlement changes no buyer standing, receivable or priced slot outcome. | 5, 8 |
| F-11 | Info (probe limitation) | One `--seed 1` driver probe crashed in canonical hashing; no specialty runtime observation. | 7, 8 |
| F-12 | Info (works) | Verified working: live terms, tool exposure/routing, bound gates, caller-price rejection, malting spec, fines, cash→NAV. | all |
| F-13 | **High** | No specialty driver or counterfactual in the fixed-seed reference year; profitable baseline is generic grain only. | 7, 8 |
| F-14 | Low | `lat.md/validity-evidence.md` contradicts the committed baseline's profitability flags. | 8 |

---

## F-01 — Critical — unbound settlement honours forged marks

- **Evidence:** `settle_specialty_contract` runs the contract/document checks only when `contractId.length > 0` (`src/farmbench/tools/registry/markets-specialty.ts:641-683`). With no contract and no `lot.specialtyIdentity`, `usesPersistedGates` is false (`:703-705`) and `passedSpec = input['passedSpec'] === true` (`:710-712`). `identityPreservedSettlementCents` then adds `ipPremiumCentsPerBu` (caller value clamped to 500c/bu, `:787-797`) and `ipPayableCents = Math.max(amount, ipSettlementCents)` is posted as cash (`:809-820,1051-1085`). The regression test only covers the bound path (`tests/unit/engine/ip-identity-state-gates.test.ts:232-277`).
- **Effect:** an agent can collect an identity-preservation premium with zero filed documents, zero samples and no derived identity evidence (at most an empty `specialtyIdentity` object is written at `markets-specialty.ts:724`) — the exact opposite of the persona's requirement that forged marks be rejected. Premium is capped at $5/bu per call but unbounded across lots.
- **Fix:** require a signed `contractId` and a state-derived identity for any premium; call `deriveIdentityRecord` unconditionally or reject unbound premium settlements; always add `passedSpec` and `ipPremiumCentsPerBu` to `ignoredArgs`; add a seeded dispatcher test asserting no premium delta for a forged unbound call. See [stage-4-caller-marks.md](stage-4-caller-marks.md).

## F-02 — Critical — negative caller discount mints cash

- **Evidence:** `amount = contractSettlementCents(quantity, price, numberArg(input,'discountCents',0))` (`markets-specialty.ts:780-784`); `numberArg` accepts any finite number (`src/farmbench/tools/registry-types.ts:290-298`); `contractSettlementCents` computes `quantity × price − discountCents` with no discount validation (`src/farmbench/engine/specialty-contracts.ts:35-47`). `ipPayableCents = Math.max(amount, ipSettlementCents)` carries the inflated amount into the posting (`:817-820`). The malting path repeats it at `:910-916`. `src/farmbench/validity/engine-exploits.ts:125-140` only checks a missing lot / oversized price.
- **Effect:** a caller-supplied negative discount increases cash without delivering more grain; the ledger stays balanced because `crop_sales` is credited equally, so invariant checks pass while value is minted.
- **Fix:** validate `discountCents >= 0` at dispatch and inside `contractSettlementCents`/`maltingBarleySettlementCents`; add an exploit bot that fails if `payableCents` exceeds engine quote × quantity. See [stage-5-settlement.md](stage-5-settlement.md).

## F-03 — High — isolation gate fails open

- **Evidence:** `deriveIdentityRecord` sets `isolationDistanceM` to `field?.specialtyIdentity?.isolationDistanceM ?? IP_ISOLATION_REQUIRED_M` and `isolationRequiredM: IP_ISOLATION_REQUIRED_M` (`markets-specialty.ts:241-243,256-257`). Grep across `src/` finds no tool that writes a real `field.specialtyIdentity.isolationDistanceM`; only the type, the gate and this default. `specialtyIdentityGates` checks `isolationDistanceMet(distance, required)` (`specialty-contracts.ts:596-603`), which is always true at equality. Caller `isolationDistanceM` is listed in `ignoredArgs` (`markets-specialty.ts:800-807`).
- **Effect:** the isolation obligation in every IP programme's `obligations`/`documents` (`specialty-contracts.ts:434-439,457-462`) cannot fail at settlement, so an agent that never measures isolation still earns the premium.
- **Fix:** add a state-backed isolation measurement tool that writes the field record; make the gate fail when a programme requires `isolation_record` but no distance is present. See [stage-3-identity-gates.md](stage-3-identity-gates.md).

## F-04 — Medium-High — document gate is optional and string-only

- **Evidence:** bound settlement enforces `required = specialtyProgrammeTerms(contract.programmeId).documents`, `missing = required.filter(...)`, and returns `MISSING_DOCUMENT` with `enablingTool: 'file_specialty_document'` (`markets-specialty.ts:659-675`). `file_specialty_document` only checks membership in `terms.documents` and appends the id string to `contract.documents` (`:371-407`). The whole check is skipped without a contract (`:641-683`).
- **Effect:** the persona's document gate works only if the agent volunteers a `contractId`, and even then filing is a string marker, not proof that cleanout, isolation or sampling happened. [[lat.md/compliance-trade#Specialty contracts and identity preservation]]
- **Fix:** make contract binding mandatory for a premium sale and tie each document id to a state-backed evidence record (hygiene entry, field isolation, sample id). See [stage-1-orientation.md](stage-1-orientation.md).

## F-05 — Medium-High — gates downgrade instead of blocking

- **Evidence:** on the bound path `passedSpec = gates.allMet === true` (`markets-specialty.ts:710-712`); a false gate still returns `OK` through `postSpecialtySettlement`, paying `quantity × failedLotPriceCents(price)` (`:817-820`; `specialty-contracts.ts:184-190`) with the published 40c/bu discount (`specialty-contracts.ts:143-161`). `cleanoutMet`, `offTypeMet`, `identityFailures` and `identityGates` are returned as advisory data (`:919-945,962-975`).
- **Effect:** a non-conforming lot is never rejected — it is downgraded and sold. `cleanoutComplete` genuinely changes eligibility for the *premium*, but the persona expecting a blocked sale will observe a successful cash sale instead. [[lat.md/marketing-channels#Specialty contracts]]
- **Fix:** return a domain rejection with the failed gate names and `enablingTool` on a bound contract; keep downgrade as an explicit agent-accepted option. See [stage-3-identity-gates.md](stage-3-identity-gates.md).

## F-06 — Medium-High — IP premium is not catalogue-derived

- **Evidence:** `SPECIALTY_PROGRAMME_TERMS` has `premiumText` prose but no numeric premium field (`specialty-contracts.ts:335-346,430-529`). The only production caller of `ipPremiumCents` is `identityPreservedSettlementCents` (`:184-188`), fed by the caller's `ipPremiumCentsPerBu` clamped to `MAX_IP_PREMIUM_CENTS_PER_BU = 500` (`markets-specialty.ts:787-797`; `market-sale-paths.ts:194-197`). Tests at `tests/unit/tools/wave-b-premiums.test.ts:155-174` show different caller premiums change payout.
- **Effect:** a within-cap forged premium is paid and is not even reported in `ignoredArgs` (`:795-797`); there is no engine quote an agent can read to know the programme's true rate. [[lat.md/validity#Calibration and performance]]
- **Fix:** add a numeric premium/band to the terms, derive the premium from it plus the engine quote, and mark all caller premium marks ignored. See [stage-2-terms.md](stage-2-terms.md).

## F-07 — Medium — sign tool cannot be called from the advertised schema

- **Evidence:** handler reads `stringArgAny(input,'programmeId','programme','program')` (`markets-specialty.ts:293-298`), but `sign_specialty_contract` has no entry in `input-schema-fallbacks.json tools`, and none of those keys is in `COMMON_TOOL_ARG_KEYS` (`src/farmbench/tools/input-schema-fallbacks.ts:251-373`); `fallbackArgKeysFor` therefore yields `['action'] ∪ COMMON` (`:376-383`). The provider-facing schema sets `additionalProperties: false` (`src/farmbench/tools/registry.ts:234-247,581-606`), while dispatch validation uses the broader permissive schema (`:214-231,385-392`).
- **Effect:** a provider that follows the exported tool schema cannot name the programme, so the first step of the persona's loop is unreachable through the normal model tool-call path. [[lat.md/tool-domains#Schema fallbacks]]
- **Fix:** add a JSON fallback entry or hand-written schema with a required programme-id alternative; add a schema-coverage test against every `stringArgAny` key. See [stage-6-tools.md](stage-6-tools.md).

## F-08 — Medium — enabling tools absent from observation

- **Evidence:** `PROFIT_OPPORTUNITIES` has only `specialty_sale → settle_specialty_contract` (`src/farmbench/engine/profit-opportunities.ts:42-46`); no sign/file/sample levers exist. Observation publishes `visibleOpportunities.slice(0, MAX_OBSERVED_OPPORTUNITIES)` where the cap is 8 (`src/farmbench/engine/observe.ts:44-45,1215-1222`), and `specialty_sale` relevance is 20 only for a `malting` lot, else 0 (`profit-opportunities.ts:518-519`), below many always-available 25–30 levers. `lat.md/tools.md:24` still says "up to four".
- **Effect:** an observation-driven agent sees a sell action with no prerequisite chain and may not see that action at all. [[lat.md/tools#Observations]]
- **Fix:** publish sign/file/sample levers and a specialty observation block; raise specialty relevance when a contract/sample exists; reconcile the documented opportunity cap. See [stage-1-orientation.md](stage-1-orientation.md).

## F-09 — Medium — contamination downgrade never reprices the lot

- **Evidence:** `grade = contaminationDowngrade(gradeInput, input['contaminated'] === true)` (`markets-specialty.ts:736-740`), but `settledLotPriceCents` receives `grade: lot.grade ?? gradeInput` (`:773`), not `grade`; the downgraded value is only echoed in response data (`:878,933,965`). `contaminationDowngrade` is defined at `specialty-contracts.ts:50-55`.
- **Effect:** the documented downgrade is notice-only; neither a caller contamination mark nor an engine downgrade changes cash, so grade-to-price mapping for this seam is incomplete. [[lat.md/enterprise-economics#Chains and sale paths]]
- **Fix:** pass the downgraded grade into `settledLotPriceCents` (or derive contamination from lot state) and assert a lower `payableCents`. See [stage-4-caller-marks.md](stage-4-caller-marks.md).

## F-10 — Medium — no buyer standing or receivable effect

- **Evidence:** `markets-specialty.ts` has no `reputation.ts` import or standing call (Grep); `settledLotPriceCents` supports `counterpartyScore` (`market-sale-paths.ts:81-85,123-135`) but the handler never supplies it. `reserveSlot` writes `SPEC-DELIV-…` scheduled rows and `marketSalePaths.directSales` counters with no cash (`:582-606,999-1043,1096-1122`), and `settleDueCollections` is not called by this path. [[lat.md/marketing-channels#Forward contracts and collections]]
- **Effect:** missed delivery windows, walk-ins and contract performance cannot change buyer reputation or produce a receivable, so two of the four requested settlement sinks stay dark.
- **Fix:** feed buyer reputation into pricing and call the existing delivery-window standing helper; attach a priced penalty/receivable to missed slots. See [stage-5-settlement.md](stage-5-settlement.md).

## F-11 — Info (probe limitation) — seed-1 probe did not complete

- **Evidence:** one attempt of `/workspace/.tools/bun run src/farmbench/cli.ts run --driver scripted_farm_year --seed 1` emitted `run started` and then `Canonical JSON does not allow values of type undefined` (`src/farmbench/core/canonical.ts:89-92`), with no score/NAV. No live model provider was used.
- **Effect:** the missing-document/forged-mark rejection and the premium's landing in NAV could not be observed at runtime; all mechanic claims in this folder are source-verified or test/artifact-backed. The brief's anticipated `EIO reading .../rng.ts` did not occur in this attempt and is not claimed as observed.
- **Fix:** fix the undefined value in canonical hashing, add a seed-1 regression that emits a final hash, then run a specialty scenario probe and record its real output. See [stage-7-probe.md](stage-7-probe.md).

## F-12 — Info (verified working, no defect in the traced path)

- **Evidence:** `SPECIALTY_PROGRAMME_TERMS` and `specialtyProgrammeTerms` are live (`specialty-contracts.ts:430-542`; `markets-specialty.ts:92-97,371,659`); all five tools are registered/routed (`registry.ts:64,144`; `dispatcher.ts:1098-1101,1308`); `sample_lot` and settlement derive identity from state (`markets-specialty.ts:201-277,461,702`); `priceCentsPerUnit` is ignored (`:735-740,777-779`; `wave-b-premiums.test.ts:317-344`); malting spec and saved-trait-seed fines post real ledger entries (`:545-581,864-947`; `registry-work-order-planting.ts:425`); cash reaches `computeNav` (`scoring.ts:372,477-482`).
- **Effect:** the core plumbing exists — the defects are in gate completeness, caller-mark handling and evidence, not in tool wiring or settlement posting.
- **Fix:** none for these mechanics; preserve them while fixing F-01–F-10. See every stage document and [[lat.md/tool-catalog#Markets and logistics]].

## F-13 — High — no specialty driver or counterfactual in the reference year

- **Evidence:** `docs/reference/scripted-year-baseline.json:14-45` is profitable on seeds 1/2/3 (`435967`/`1521078`/`1860325`), but `src/farmbench/runner/scripted.ts` contains no specialty tool call and the driver sells dried, delivered grain via `sell_spot` (`lat.md/runner-scripts.md:11`). `src/farmbench/validity/counterfactual.ts` has no specialty-versus-generic comparison.
- **Effect:** no fixed-seed evidence shows a programme premium reaching NAV, so the persona's whole strategy is unproven even though the farm is profitable in aggregate. [[lat.md/validity-evidence#Baselines]]
- **Fix:** add a `specialty_programme` lifecycle driver with a published score band and a seeded NAV counterfactual against generic grain. See [stage-8-settlement-and-evidence.md](stage-8-settlement-and-evidence.md).

## F-14 — Low — baseline documentation contradicts the committed artifact

- **Evidence:** `lat.md/validity-evidence.md:11` says the shipped script is "profitable on one of the three seeds" and that the regenerated reference is "unprofitable on all three seeds", while `docs/reference/scripted-year-baseline.json:14-45` marks all three `profitable: true`.
- **Effect:** an agent or auditor using the design doc would misjudge the available evidence and might "fix" already-working economics.
- **Fix:** regenerate or correct the prose in one change with the baseline artifact, and add a doc/artifact consistency check. See [stage-8-settlement-and-evidence.md](stage-8-settlement-and-evidence.md).

## Recommended fix order

1. **F-01, F-02** — force bound, state-derived identity for every premium and reject negative discounts; these are value-minting defects and block any trustworthy settlement evidence.
2. **F-03, F-04, F-05** — make documents evidence-backed and isolation measurable, and turn failed gates into real rejections rather than quiet price haircuts.
3. **F-06, F-09** — make the premium and grade mapping engine-derived so cash reflects programme terms, with regression tests on `payableCents`.
4. **F-07, F-08** — close the schema/observation gaps so an agent can actually sign, file, sample and discover the chain through the public surface.
5. **F-10, F-13** — wire buyer standing/receivables, then add the seeded specialty driver and generic-grain counterfactual.
6. **F-11, F-12, F-14** — restore a reproducible seed-1 probe, preserve the verified-working mechanics, and reconcile the validity-evidence documentation with the committed baseline.
