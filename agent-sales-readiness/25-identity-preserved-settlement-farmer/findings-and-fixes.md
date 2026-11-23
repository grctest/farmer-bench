# Findings and fixes — identity-preserved-settlement farmer

Severity-ranked findings from a source-verified audit of the IP-settlement sales loop. Every section-4 symbol was opened in source and its callers traced across `src/` and `tests/`, along with dispatcher registration, provider-schema generation, work-order binding, seed-chain derivation, ledger posting and the malting/buyer-standing side paths. One fixed-seed (`--seed 1`) noop dispatcher probe ran successfully but exercises no specialty tool, so IP claims rest on caller chains, unit/exploit tests and the committed `docs/reference/scripted-year-baseline.json`; the probe limitation is F-12. No live model provider was used. Cross-references point to the stage documents in this folder.

## Summary table

| ID | Severity | Finding | Stage |
|---|---|---|---|
| F-01 | **Critical** | Caller-supplied `passedSpec` grants the capped premium with no contract, sample or identity evidence. | 2, 4, 6, 7 |
| F-02 | **High** | Isolation gate is structurally fail-open: `isolationDistanceM` always defaults to the required 50 m. | 3, 6 |
| F-03 | **High** | `buildObservation` has no IP contract/gate/sample view and `specialty_sale` ignores ordinary IP lots. | 1, 2 |
| F-04 | Medium-High | `sign_specialty_contract` provider schema omits `programmeId`, the only argument its handler reads. | 2 |
| F-05 | Medium | `contaminationDowngrade` is response-only: no grade relabel reaches price or lot state. | 5 |
| F-06 | Medium | Specialty settlement ignores buyer standing and delivery penalties; slot reservation is notice-only. | 7, 8 |
| F-07 | Medium | Refuge shortfall is notice-only at seed order and the gate is waived unless acreage is attested. | 3, 6 |
| F-08 | Medium | Off-type "sample" is caller seed-purity attestation recomputed at settlement, not persisted evidence. | 3, 6 |
| F-09 | Low | `file_specialty_document` is a string checkbox with no evidence binding. | 2 |
| F-10 | Low | `validity-evidence.md` profitability sentence contradicts the committed artifact. | 8 |
| F-11 | Info (works) | Sign/document/sample/contract binding, state-derived gates, capped premium and 40¢ failed-lot discount reach real ledger cash; caller prices rejected. | all |
| F-12 | Info | `--seed 1` noop probe succeeded but exercises no specialty tool; no specialty runtime probe exists. | 8 |

---

## F-01 — Critical — caller-supplied `passedSpec` bypasses every identity gate

- **Evidence:** In `src/farmbench/tools/registry/markets-specialty.ts:703-712`, `usesPersistedGates = (contract !== undefined || lot.specialtyIdentity !== undefined) && gates !== undefined` and `passedSpec = usesPersistedGates ? gates?.allMet === true : input['passedSpec'] === true`. With no contract and no lot identity, `passedSpec` is the caller's literal boolean. `identityPreservedSettlementCents` then pays `quantity×price + ipPremiumCents(...)` (`src/farmbench/engine/specialty-contracts.ts:184-189`) and `ipPayableCents` posts it (`markets-specialty.ts:817-820,1063-1086`). The bypass is exercised by `tests/unit/tools/wave-b-premiums.test.ts:155-174,322-344`; no exploit bot covers it (`src/farmbench/validity/engine-exploits.ts:125-140` only checks settlement without a lot).
- **Effect:** A profit-seeking agent can collect the capped 500¢/bu IP premium on any graded lot by passing `passedSpec:true` without signing a contract, filing documents, cleaning equipment or sampling — the exact invariant the persona exists to test is violated.
- **Fix:** Delete the `input['passedSpec']` fallback; require a signed contract or persisted lot identity for any IP settlement and derive `passedSpec` only from `gates.allMet`. Keep a separately labelled commodity path for ordinary graded sales and rewrite `wave-b-premiums.test.ts` around real contracts. Add an exploit probe asserting no premium without identity ([[lat.md/validity#Exploits, metamorphic, and counterfactual]]).

## F-02 — High — isolation gate can never fail

- **Evidence:** `src/farmbench/tools/registry/markets-specialty.ts:241-242` sets `isolationDistanceM = field?.specialtyIdentity?.isolationDistanceM ?? IP_ISOLATION_REQUIRED_M` (50 m at `src/farmbench/engine/specialty-contracts.ts:117`) and `:257` sets `isolationRequiredM` to the same constant. A source-wide search finds no other production writer of `isolationDistanceM`; the only writes are the derived 50 m via `withFieldIdentity` in `sample_lot` (`markets-specialty.ts:463-466`). `isolationDistanceMet` (`specialty-contracts.ts:104-115`) has no production caller except `specialtyIdentityGates:600`.
- **Effect:** One of the four gates the prompt requires to fail closed is permanently true, so "fail each gate in turn" cannot include isolation through the public surface; an agent can never be penalised for isolation.
- **Fix:** Add a `record_isolation` tool (or evidence argument) that writes a measured field `isolationDistanceM`, stop defaulting to the required distance in `deriveIdentityRecord`, and add a seeded test that a 30 m record flips `allMet` and lowers `payableCents` ([[lat.md/state-seams#Field and records]]). Also restrict `machineIds` to the current year so cleanout cannot false-fail later years (`markets-specialty.ts:215-231`).

## F-03 — High — no IP state in observation; opportunity blind to IP lots

- **Evidence:** `src/farmbench/engine/observe.ts` has zero occurrences of `specialty`, `sample_lot` or `passedSpec`; `buildObservation` projects opportunities at `:1215-1222` with `MAX_OBSERVED_OPPORTUNITIES = 8` at `:45`. `src/farmbench/engine/profit-opportunities.ts:323-332` matches only `VAL-LOT-` ids, `grade === 'malting'`, top-level `lot.programmeId`/`contractId`, or barley product ids. Harvested IP grain lots carry the programme only under `specialtyIdentity` (`src/farmbench/engine/harvest.ts:365-377`). No tool lists signed contracts (seam referenced only at `markets-specialty.ts:75,87,1149`).
- **Effect:** An agent cannot see contract terms, remaining documents, gate status or sample status from `get_observation`, and the `specialty_sale` hint never appears for the persona's corn/soy lots; the sign response's `contractId` must be remembered or the sale cannot be bound.
- **Fix:** Add `specialtyContracts`/`specialtySamples` to `Observation` and a `get_specialty_status` read tool; widen `opportunityAvailable('specialty_sale')` to `lot.specialtyIdentity?.programmeId !== undefined` ([[lat.md/tools#Observations]]).

## F-04 — Medium-High — `sign_specialty_contract` provider schema omits `programmeId`

- **Evidence:** The handler reads `programmeId`/`programme`/`program` (`src/farmbench/tools/registry/markets-specialty.ts:293-298`), but the tool has no `inputSchema` and no entry in `src/farmbench/tools/input-schema-fallbacks.json`'s `tools` map (372 entries; `get_specialty_terms` and `settle_specialty_contract` are present, sign/document/sample are not). Its generated schema is `['action'] ∪ COMMON_TOOL_ARG_KEYS` (`input-schema-fallbacks.ts:376-383`; common set at `:251-373`), which contains none of those spellings. Dispatcher validation uses the broad `validationInputSchema` (`src/farmbench/tools/registry.ts:294-303,390`; `src/farmbench/runner/tool-validation.ts:57`), so a hand-crafted call works and returns `UNKNOWN_PROGRAMME` only when the argument is absent (`:303-307`).
- **Effect:** A provider that follows the advertised closed schema cannot supply the programme at all, so the first link of the documented loop is unreachable for native tool callers even though the handler is live.
- **Fix:** Add explicit fallback JSON entries/hand-written schemas for the three specialty entries and add `programmeId|programme|program` to `COMMON_TOOL_ARG_KEYS`; assert in a schema test that every `stringArgAny` key is advertised ([[lat.md/tool-domains#Schema fallbacks]]).

## F-05 — Medium — `contaminationDowngrade` is notice-only

- **Evidence:** `src/farmbench/tools/registry/markets-specialty.ts:735-740` computes `grade = contaminationDowngrade(gradeInput, input['contaminated'] === true)` (`src/farmbench/engine/specialty-contracts.ts:50-55`), but `settledLotPriceCents` is called with `grade: lot.grade ?? gradeInput` at `:773`, not the downgraded value. The relabelled string appears only in response data (`:877,965`).
- **Effect:** A `contaminated:true` flag changes no lot state, no grade haircut and no cash; [[lat.md/compliance-trade#Specialty contracts and identity preservation]] documents a real downgrade that is cosmetic in the settlement path.
- **Fix:** Use `grade` in the pricing call and persist the downgraded grade on the lot so `qualityAdjustedPriceCents`/`GRADE_DISCOUNTS` (`src/farmbench/engine/market-sale-paths.ts:22-37,61-69`) apply ([[lat.md/enterprise-economics#Chains and sale paths]]).

## F-06 — Medium — buyer standing and delivery penalties absent from specialty settlement

- **Evidence:** `settledLotPriceCents` supports `counterpartyScore`/`deliveryMissPenaltyCents` (`src/farmbench/engine/market-sale-paths.ts:81-84,123-135`), but the specialty call omits both (`markets-specialty.ts:744-775`), unlike logistics (`src/farmbench/tools/registry/logistics.ts:628,761-762,972`) and direct sales (`src/farmbench/tools/registry/market-channels.ts:530-531`). `reserveProcessorSlot` writes `amountCents:null` scheduled items and slot counters only (`markets-specialty.ts:999-1043,1099-1122`); no `settleDueCollections` hook (`src/farmbench/engine/marketing-contracts.ts:81,654`) is connected. The programme trap text promises a standing cost (`specialty-contracts.ts:527`).
- **Effect:** Missed specialty delivery windows do not change buyer reputation, price or receivables; the persona's standing channel is inert.
- **Fix:** Pass engine-derived buyer score and delivery-miss penalty into the specialty price and write standing on a miss; route reserved deliveries through `settleDueCollections` ([[lat.md/marketing-channels#Forward contracts and collections]]).

## F-07 — Medium — refuge shortfall notice-only; gate waived unless attested

- **Evidence:** `src/farmbench/engine/input-market.ts:792-813` creates `NOTICE-REFUGE-...` saying "planting-side block applies at planting", but no planting work-order file references `refuge`. `specialtyIdentityGates` waives refuge when `record.refugeTotalAcres === undefined` (`src/farmbench/engine/specialty-contracts.ts:616-618`); the fields come only from caller `order_input` options (`src/farmbench/tools/registry/inputs.ts:161-168,233-238`).
- **Effect:** The documented refuge discipline is advisory unless the volunteer agent supplies acreage, and the promised enforcement point does not exist; `refugeComplianceMet` is live only inside the settlement gate (`input-market.ts:299`).
- **Fix:** Implement the planting-side block or remove the waiver for programmes requiring the document; derive refuge acreage from planted field state rather than caller attestation ([[lat.md/compliance-trade#Specialty contracts and identity preservation]]).

## F-08 — Medium — off-type sample is seed-purity attestation, not persisted evidence

- **Evidence:** `src/farmbench/tools/registry/markets-specialty.ts:263-265` derives `offTypePct = offTypePctFromSeedPurity(purity)`; `purity` is a caller `order_input` option (`src/farmbench/tools/registry/inputs.ts:177-179`) with certified default 0.99 / saved 0.95 (`src/farmbench/engine/input-market.ts:436-457`). `sample_lot` persists an `offTypePct` on the lot (`markets-specialty.ts:463-466,273`) but settlement recomputes from the seed chain (`:695-702`).
- **Effect:** Buying certified seed with `purity:1` guarantees the 2% tolerance gate, and the actual sample record has no effect on payment; there is no independent measurement.
- **Fix:** Store a state-derived sampled value on the lot from `sample_lot`, read that value at settlement, and cap purchasable purity at the certified ceiling ([[lat.md/tool-catalog#Markets and logistics]]).

## F-09 — Low — document filing is a string checkbox

- **Evidence:** `src/farmbench/tools/registry/markets-specialty.ts:371-383` only checks `terms.documents.includes(document)`; the bound settlement's `MISSING_DOCUMENT` check (`:659-675`) reads `contract.documents` strings, while cleanout/off-type evidence is separately recomputed (`:258-265`).
- **Effect:** An agent can file `cleanout_log` and `off_type_sample` without the underlying state, so the paperwork gate does not attest what it claims.
- **Fix:** Either require the corresponding derived evidence at filing time or describe the tool plainly as a paperwork flag and rely only on the state-derived gates ([[lat.md/compliance-trade#Records and logbooks]]).

## F-10 — Low — doc/artifact profitability drift

- **Evidence:** `[[lat.md/validity-evidence#Baselines]]` says the shipped script is "profitable on one of the three seeds"; `docs/reference/scripted-year-baseline.json` records all three seeds `profitable:true` (`profitCents` 435967 / 1521078 / 1860325). The same doc notes no profitability floor is enforced and costs/yields need calibration.
- **Effect:** A valuation claim that quotes the prose will understate the published reference and mislead an agent judging whether the IP edge matters.
- **Fix:** Reconcile the sentence with the artifact and make `scripts/check-reference-year.ts`/V-gates read the artifact values rather than prose ([[lat.md/validity#Calibration and performance]]).

## F-11 — Info (verified working, no fix required)

- `specialtyMarketToolEntries` is registered once (`src/farmbench/tools/registry.ts:144,359-408`) and dispatched by tool name (`findTool` at `:447-448`); sign/document/sample/settle all mutate real state (`src/farmbench/tools/registry/markets-specialty.ts:317-342,391-397,460-477,949-977`).
- `specialtyIdentityGates` composes all six gates into `allMet` (`src/farmbench/engine/specialty-contracts.ts:580-630`); `cleanoutComplete`, `isolationDistanceMet`, `offTypeToleranceMet`, `refugeComplianceMet`, `isApprovedSeedSku`, `seedSkuGateMet`, `programmeIdForContract`, `postStewardshipFine`, `cleanoutHoursLoggedFromRecords`, `offTypePctFromSeedPurity`, `plantingBlocked`, `stewardshipAudit`, `maltingBarleySettlementCents` and `maltingContractClaimStatus` all have live production callers in `markets-specialty.ts`/`registry-work-order-planting.ts`/`input-market.ts` (not just tests).
- `ipPremiumCents` → `identityPreservedSettlementCents` → capped `ipPayableCents` → `cash`/`crop_sales` ledger posting with mirrored `finance.cashCents` (`specialty-contracts.ts:58-69,172-191`; `markets-specialty.ts:787-820,1063-1086`; `market-sale-paths.ts:197`); the 40¢/bu failed-lot discount is paid on the false branch (`specialty-contracts.ts:144,147-161,190`).
- Caller prices are rejected with `ignoredArgs` (`markets-specialty.ts:735,777-779`; `tests/unit/tools/wave-b-premiums.test.ts:322-344`; `src/farmbench/validity/engine-exploits.ts:125-140`); lots are consumed once, double settle rejected, and `settledLotIds` bound (`markets-specialty.ts:613-640,676-682,949-957,1146-1167`).
- Planting-side licence enforcement is real: saved trait seed is refused and fined 50,000¢ (`registry-work-order-planting.ts:424-434`; `specialty-contracts.ts:194,396-423`), and seed SKU approval is checked against the signed programme (`:497-519,1011-1032`).

## F-12 — Info — probe limitation (no specialty runtime probe)

- **Evidence:** One attempted probe, `bun run farmbench run --seed 1`, completed `noop_loop`: 1460 steps, `navCents:20052656`, `finalHash:21cf24d5c9e9879c2f532dc00492668aee4966954d0a8b2311aa64dcece62015`. It calls no specialty tool. The shared brief documents intermittent `EIO reading .../src/farmbench/core/rng.ts` and 9p `Input/output error` failures; no probe result has been fabricated.
- **Effect:** All IP-specific conclusions are source/test/artifact-derived; no runtime trace proves the premium lands in cash across a full season, and no conforming-vs-failed counterfactual exists.
- **Fix:** When the mount is stable, run a fixed-seed `--seed 1` `createRun` → `createSession` → `invokeTool` specialty driver and publish the checked-in NAV/cash deltas; retry EIO-afflicted reads/writes ([[lat.md/validity-evidence#Baselines]]).

## Recommended fix order

1. **F-01** — remove the caller `passedSpec` fallback and add the no-identity exploit test; without this, no gate can be trusted.
2. **F-02, F-07, F-08** — make isolation writable, refuge non-waivable and off-type sample-derived so all four gates can actually fail.
3. **F-03, F-04** — expose contracts/gates/samples in observation and advertise the sign tool's `programmeId`, so an agent can perceive and invoke the loop.
4. **F-05, F-06** — make the contamination downgrade and buyer-standing/delivery penalties reach price, lot state and NAV.
5. **F-09, F-10** — tighten document evidence and reconcile the profitability prose with the committed artifact.
6. **F-12** — add the seeded specialty driver/counterfactual and rerun the probe once the filesystem is stable; verify the conforming arm beats the failed arm on seed 1.
