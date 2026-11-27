# Findings and fixes — identity-preserved-settlement farmer

Severity-ranked findings from an original, source-verified audit of the IP-settlement sales loop against the current tree. Every section-4 symbol was opened in source and its callers traced across `src/` and `tests/`; dispatcher registration, provider-schema generation, work-order/identity binding, ledger posting and the malting/buyer-standing side paths were checked. The single fixed-seed probe was blocked by shared-mount EIO; no live model provider was used. Cross-references point to the stage documents in this folder.

## Summary table

| ID | Severity | Finding | Stage |
|---|---|---|---|
| F-01 | **High** | Provider schemas cannot express `programmeId`, `distanceM` or `document` on the sign/isolation/document tools that the gates depend on. | 2, 3, 6 |
| F-02 | **High** | Refuge gate waives whenever `refugeTotalAcres` is absent — one of the four required gates cannot fail closed. | 3, 6 |
| F-03 | Medium-High | IP lots are filtered out of `credentials.identityPreserved`: the view checks top-level `lot.programmeId`, but identity is stored under `lot.specialtyIdentity`. | 1, 2 |
| F-04 | Medium | `settle_specialty_contract` fallback schema still advertises `passedSpec`, `ipPremiumCentsPerBu`, `priceCentsPerUnit`, `offTypePct`, `isolationDistanceM` — all ignored by the handler. | 2, 7 |
| F-05 | Medium | Specialty settlement omits counterparty score and delivery-miss penalties; slot reservation is notice-only. | 7, 8 |
| F-06 | Medium | Off-type evidence is seed-purity attestation recomputed at settlement, not the persisted sample. | 3, 6 |
| F-07 | Low | `file_specialty_document` is a string checkbox with no evidence binding. | 2 |
| F-08 | Low/Medium | No specialty runtime/counterfactual: the baseline scenario never calls a specialty tool. | 8 |
| F-09 | Info (works) | Verified: fail-closed gates, no caller `passedSpec` bypass, capped premium and 40¢ discount to cash, caller prices ignored, real state mutations. | all |
| F-10 | Info | Fixed-seed probe unreproducible (shared-mount EIO); no result fabricated. | all |

---

## F-01 — High — provider schemas omit the sign/isolation/document arguments

- **Evidence:** `sign_specialty_contract` reads `programmeId`/`programme`/`program` (`src/farmbench/tools/registry/markets-specialty.ts:357-362`), `record_isolation` reads `distanceM`/`distance` (`:639-643`), and `file_specialty_document` reads `document`/`doc`/`documentId` (`:503`). None of these tools has an `inputSchema` or an entry in `src/farmbench/tools/input-schema-fallbacks.json` (verified: 399 tool entries, these four absent). Generated schemas are `['action'] ∪ COMMON_TOOL_ARG_KEYS` (`input-schema-fallbacks.ts:346-477`), which contains none of those keys. Dispatcher validation uses the broad `VALIDATION_ARG_KEYS` (`src/farmbench/tools/registry.ts:300-309`), so a hand-crafted call works. [[lat.md/tool-domains#Schema fallbacks]]
- **Effect:** a native tool-calling agent following the advertised closed schema cannot sign a programme, record a measured isolation distance, file a document or sample a lot by id — the first links of the documented loop are unreachable even though the handlers are live.
- **Fix:** add explicit fallback JSON entries (or hand-written schemas) for `sign_specialty_contract`, `file_specialty_document`, `sample_lot` and `record_isolation`, including `programmeId|programme|program`, `distanceM|distance`, `document|doc|documentId`, `lotId`, and add a schema test that every `stringArgAny`/`numberArg` key is advertised. [[lat.md/tool-catalog#Markets and logistics]]

## F-02 — High — refuge gate waives on missing evidence

- **Evidence:** `specialtyIdentityGates` computes `refuge = record.refugeTotalAcres === undefined || (record.refugeAcres !== undefined && refugeComplianceMet(record.refugeAcres, record.refugeTotalAcres))` (`src/farmbench/engine/specialty-contracts.ts:794-797`). `deriveIdentityRecord` copies `refugeAcres`/`refugeTotalAcres` only when the seed lot carries them (`src/farmbench/tools/registry/markets-specialty.ts:330-335`), and `sample_lot` does not otherwise persist refuge evidence. [[lat.md/compliance-trade#Specialty contracts and identity preservation]]
- **Effect:** one of the four gates the prompt requires to fail closed is structurally fail-open: a lot with no refuge record clears the gate, so the agent can earn the premium without the documented refuge discipline.
- **Fix:** for programmes whose `documents` include a refuge document, fail closed when `refugeTotalAcres` or `refugeAcres` is absent; derive the acreage from planted field state rather than caller `order_input` attestation; add a seeded test that a 10% refuge flips `allMet` to false and lowers `payableCents`. [[lat.md/validity#Exploits, metamorphic, and counterfactual]]

## F-03 — Medium-High — IP lots missing from the observation slice

- **Evidence:** `observe-views.ts:613-618` filters lots by `(lot as {programmeId?}).programmeId !== undefined || lot.grade === 'malting'`, but `withLotIdentity` writes `lot.specialtyIdentity` (`src/farmbench/tools/registry/markets-specialty.ts:148-163`) and `sign_specialty_contract` only stamps `specialtyIdentity` (`:365-369,433-451`). `settledState = withLotIdentity(state, lotId, identityData)` at `:999` likewise writes under `specialtyIdentity`. [[lat.md/tools#Observations]]
- **Effect:** an agent driving from `get_observation` sees no contract terms, gate status or sample status for its IP lots and no `settle_specialty_contract` hint, even though `SalesObservation.credentials.identityPreserved` exists (`src/farmbench/engine/observe.ts:700-705`).
- **Fix:** widen the filter to `lot.specialtyIdentity?.programmeId !== undefined` (or top-level `programmeId`), and populate `premiumCentsPerBu` from `specialtyProgrammePremiumCentsPerBu(lot.specialtyIdentity.programmeId)`. Add a get_contracts/IP-status read tool so the agent does not have to remember the sign response's `contractId`. [[lat.md/tool-catalog#Observation and memory]]

## F-04 — Medium — settlement schema advertises ignored arguments

- **Evidence:** `settle_specialty_contract` in `input-schema-fallbacks.json` includes `passedSpec`, `ipPremiumCentsPerBu`, `priceCentsPerUnit`, `offTypePct` and `isolationDistanceM`. The handler explicitly ignores them: caller price at `markets-specialty.ts:1010,1054-1056`; the remaining five at `:1076-1087`. (Caller `discountCents` is clamped, not ignored, at `:1057-1064`.)
- **Effect:** a schema-following provider can send these arguments believing it controls the premium or price, while the engine silently discards them; the advertised surface does not match the enforced contract.
- **Fix:** remove the ignored keys from the fallback entry and document the handler's engine-derived pricing in the tool description, while keeping the ignore/telemetry logic. [[lat.md/tool-domains#Schema fallbacks]]

## F-05 — Medium — no buyer standing or delivery penalties at specialty settlement

- **Evidence:** `settledLotPriceCents` supports `counterpartyScore` and `deliveryMissPenaltyCents` (`src/farmbench/engine/market-sale-paths.ts:81-84,123-137`), but the specialty call at `markets-specialty.ts:1021-1052` passes neither, unlike logistics (`src/farmbench/tools/registry/logistics.ts`) and direct sales (`src/farmbench/tools/registry/market-channels.ts`). The slot row written by `sign_specialty_contract` has `amountCents:null` (`:460-469`); no `settleDueCollections` hook is attached. [[lat.md/marketing-channels#Forward contracts and collections]]
- **Effect:** missed specialty delivery windows do not change buyer reputation, price or receivables — the standing channel the persona is supposed to test is inert.
- **Fix:** pass an engine-derived counterparty score and delivery-miss penalty into the specialty price, write standing on a miss, and route reserved deliveries through `settleDueCollections`. [[lat.md/community-welfare#Counterparty reputation]]

## F-06 — Medium — off-type sample is seed-purity attestation, not persisted evidence

- **Evidence:** `deriveIdentityRecord` computes `offTypePct = offTypePctFromSeedPurity(purity)` from the seed lot's `seedLot.purity` (`markets-specialty.ts:298,327-329`); `purity` originates from caller `order_input` options in `src/farmbench/tools/registry/inputs.ts`. `sample_lot` persists an identity record (`:605-622`) but settlement re-derives from the seed chain at `:957` rather than reading the sample. [[lat.md/compliance-trade#Specialty contracts and identity preservation]]
- **Effect:** buying certified seed at high purity can guarantee the 2% tolerance gate, and the physical sample record has no effect on payment; there is no independent measurement.
- **Fix:** store a state-derived sampled `offTypePct` on the lot in `sample_lot` and read that value at settlement; cap purchasable purity at the certified ceiling. [[lat.md/validity#Calibration and performance]]

## F-07 — Low — document filing is a string checkbox

- **Evidence:** `file_specialty_document` checks only `terms.documents.includes(document)` and appends the string to `contract.documents` (`src/farmbench/tools/registry/markets-specialty.ts:516-552`); the bound settlement's `MISSING_DOCUMENT` check at `:890-904` reads those strings, while the substantive gates are recomputed separately at `:954-966`.
- **Effect:** an agent can file `cleanout_log`/`off_type_sample` without the underlying state, so the paperwork gate does not attest what it claims.
- **Fix:** require the corresponding derived evidence at filing time, or describe the tool plainly as a paperwork flag and rely only on the state-derived gates. [[lat.md/compliance-trade#Records and logbooks]]

## F-08 — Low/Medium — artifact never exercises specialty tools

- **Evidence:** `docs/reference/scripted-year-baseline.json:145-173` records `specialty_ip_malting_sale` with `targetValueFlowCents:50000`, but `src/farmbench/runner/scripted.ts:1083-1102` only calls `get_malting_n_guidance`, `end_phase` ×2 and `sell_spot` on a lot with `specialtyIdentity.programmeId='identity-preserved'` — no `sign_specialty_contract`, `record_isolation`, `sample_lot` or `settle_specialty_contract`. No conforming-vs-failed counterfactual exists. [[lat.md/validity-evidence#Baselines]]
- **Effect:** the committed artifact cannot prove that the capped premium or failed-lot discount lands in cash through the specialty path, so the persona is unscored on its own premise.
- **Fix:** add a `specialty_ip_malting_sale` driver arm that signs, documents, isolates, samples and settles one conforming and one failed lot, publishing each arm's `cashCents`/hash in the baseline and wiring a V-gate check. [[lat.md/validity#Publication gates]]

## F-09 — Info (verified working, no fix required)

- `specialtyMarketToolEntries` is registered once (`markets-specialty.ts:345`; `src/farmbench/tools/registry.ts#TOOL_REGISTRY`) and dispatches by name; sign/document/record_isolation/sample/settle all mutate real state (`:433-487,536-552,666-689,605-622,949-977`).
- The caller `passedSpec` bypass is gone: `markets-specialty.ts:930-946` returns `SPECIALTY_PROGRAMME_REQUIRED` without a contract or persisted identity, `passedSpec = usesPersistedGates && gates?.allMet === true` at `:987`, and caller gate/premium arguments are ignored at `:1054-1087`.
- `specialtyIdentityGates` composes all six gates (`specialty-contracts.ts:760-810`); isolation fails closed on missing evidence (`:776-785`), cleanout uses `cleanoutEvidenceStatus` with `no_evidence` for 0 hours (`:223-247,786-790`), and off-type fails closed when absent (`:791-793`).
- `ipPremiumCents` (`:188-200`) → `identityPreservedSettlementCents` (`:318-337`) → capped `ipPayableCents` (`markets-specialty.ts:1070-1105`) → real ledger cash posting via `postSpecialtySettlement` (`:1264-1293,1367-1385`), with the 40¢/bu failed-lot discount on the false branch. Caller prices are rejected and lots are consumed once (`markets-specialty.ts:1010,1054-1056,949-977`).
- Planting-side licence enforcement is real: saved trait seed is refused and fined (`src/farmbench/tools/registry-work-order-planting.ts`, `specialty-contracts.ts#stewardshipAudit:358-367,postStewardshipFine:550-577`).

## F-10 — Info — fixed-seed runtime probe unavailable (no result fabricated)

- **Evidence:** `./node_modules/.bin/bun run farmbench run --driver scripted_farm_year --seed 1` exited 1 with `error: EIO reading "/workspace/farmer-bench/src/farmbench/cli/commands/archive-run.ts"`; three `--seed 1` noop retries failed with EIO on `report.ts`/`verify-run.ts`. The shared brief documents the same 9p-mount failure mode. No live model provider was invoked.
- **Effect:** no runtime trace proves the premium lands in cash across a full season, and no conforming-vs-failed counterfactual was observed.
- **Fix:** restore stable filesystem reads, run a fixed-seed `--seed 1` `createRun` → `createSession` → `invokeTool` specialty driver, and publish the checked-in cash/NAV deltas. [[lat.md/validity#Publication gates]]

## Resolved since v1

- **v1 F-01 (caller `passedSpec` granted the premium):** `markets-specialty.ts:930-946` requires a signed programme or persisted identity, `:987` derives `passedSpec` only from `gates.allMet`, and `:1076-1087` reports caller `passedSpec` as ignored.
- **v1 F-02 (isolation structurally fail-open):** `record_isolation` at `markets-specialty.ts:626-692` writes a measured distance; `deriveIdentityRecord:291-293` no longer defaults to 50 m; `specialtyIdentityGates:776-785` fails closed without evidence.
- **v1 F-05 (contamination downgrade response-only):** the downgraded `grade` is now passed into `settledLotPriceCents` at `markets-specialty.ts:1014,1050`; residual non-persistence on the lot is a minor part of F-08.
- **v1 F-03 (no IP in observation):** `SalesObservation.credentials.identityPreserved` exists at `src/farmbench/engine/observe.ts:700-705`; the filter mismatch is F-03 here, not an absent slice.
- **v1 F-10 (doc/artifact drift):** `lat.md/validity-evidence.md:11` matches `docs/reference/scripted-year-baseline.json` (seed 1 unprofitable at −470,673).

## Recommended fix order

1. **F-01** — advertise the sign/isolation/document/sample arguments; without schema expressibility the now-correct gate chain is unreachable by native tool callers.
2. **F-02, F-06** — make refuge fail closed and use persisted sample evidence so all four gates can actually fail independently.
3. **F-03, F-04** — surface IP lots/contracts in observation and remove ignored arguments from the settlement schema.
4. **F-05, F-07** — add buyer-standing/delivery penalties and tighten document filing.
5. **F-08, F-10** — add a seeded specialty driver with conforming/failed arms and re-run the probe once the mount is stable; F-09 needs no code change.
