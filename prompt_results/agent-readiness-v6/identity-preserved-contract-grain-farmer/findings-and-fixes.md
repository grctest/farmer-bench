# Findings and fixes

Re-derived on 2026-12-28 from the current tree for `prompts/scenario-prompts/25-identity-preserved-contract-grain-farmer.md`.

Evidence provenance: seed `static-audit-2026-12-28`, rulesetId `realism_v1`, opening scenario canonical default, 365-day horizon. Method: static source verification only. Evidence class `source-verified` for every finding; no `runtime-probed` or `committed-artifact` claim is made. No source, test, catalog, config or `lat.md/` file was modified.

Prior-audit carry-over: F25-01's deadline gap is resolved — `namedDeadlines` now scans `signedSpecialtyContracts` and publishes `specialty:delivery:<id>` with `settle_specialty_contract`. The narrowed helper `specialtyContractDeadlines` remains with no caller (see F25-13).

---

## F25-02 — Critical — IP/malting cleanout evidence is unsatisfiable

**Observation (source-verified).** `specialtyIdentityGates` requires `cleanoutComplete(cleanoutHoursLogged, cleanoutHoursRequired)` for every programme that lists `cleanout_log` (all grain programmes: `ip_corn`, `ip_soybean`, `malting_barley`, `high_oleic_soybean`, `food_grade_oats`, `food_grade_dry_bean`, `ip_sorghum`, `canola_oil`). `deriveIdentityRecord` computes `cleanoutHoursLogged` only from `extendedSystems.sprayerHygiene.machines` whose `machineId` is among the plant/harvest work-order machine ids. Two facts make that set empty:

- `registerSprayer` rejects any machine whose catalogue `equipmentId` does not contain `sprayer` (`src/farmbench/engine/sprayer-hygiene.ts:245`), so `planter_8row`, `combine_class7` and `CONTRACTOR` can never be in the hygiene seam.
- `clean_implement` (`src/farmbench/tools/registry/machinery-logistics.ts:445`) writes `state.machinery.machines[].lastCleanout*`, which `deriveIdentityRecord` never reads.

`cleanoutEvidenceStatus(0, n)` never returns `'met'` (`hoursLogged <= 0` returns `'no_evidence'` first), so `specialtyIdentityGates(...).cleanout === false` and `settle_specialty_contract` returns `IDENTITY_GATES_FAILED` with `enablingTool: sample_lot`, which cannot change the result.

**Exact fix.** In `src/farmbench/tools/registry/markets-specialty.ts#deriveIdentityRecord`, count a plant/harvest machine as cleaned when either (a) its `state.machinery.machines` record (from `clean_implement`) has `lastCleanoutYearIndex === state.clock.yearIndex`, or (b) a hygiene record exists; OR add a dedicated engine helper (e.g. `cleanoutEvidenceForField`) that owns the rule and have both the tool and any future caller use it. Also add a `clean_implement` path for combines (kind `harvest`), or expose a cleanout evidence tool that records `{machineId, yearIndex, day, hours}` on the plant/harvest machine's record. `cleanoutHoursRequired` should count the machines that actually worked the field (planter + combine/truck) plus prepped bins.

**Regression tests.**
- Positive: create a farm, plant and harvest barley with `planter_8row`/`combine_class7`, run `clean_implement` (and a combine/truck cleanout as chosen), record isolation, `sample_lot` with `contractId`, then `settle_specialty_contract` — expect `OK`, `identityGates.cleanout === true`, and cash posted.
- Negative: omit the cleanout step; `sample_lot` must report `failed` containing `cleanout`, and `settle_specialty_contract` must return `IDENTITY_GATES_FAILED` with `settlementCents: 0` and no ledger entry.

---

## F25-03 — Critical — Premium minted without a signed contract via `sample_lot`

**Observation (source-verified).** `sample_lot` resolves `programmeId` from its caller (`input.programmeId`/`input.contractKind`) when no contract is supplied and persists the derived record on the lot/field. `settle_specialty_contract` treats a lot with a persisted `specialtyIdentity` as `usesPersistedGates` and pays `specialtyProgrammePremiumCentsPerBu(programmeId)` with no `contractId`.

Any programme whose `documents` omit `cleanout_log`, `isolation_record`, `off_type_sample` and `approved_seed_sku` and whose `requiresStewardshipAudit` is not true yields `gates.allMet === true` from an empty record:

- `ethanol_processor`: documents `delivery_slot`, `moisture_record`, `test_weight_record`; `premiumCentsPerBu: 25`; no `allowedCropIds`. Any bushel lot can be sampled as `ethanol_processor` and settled for +25 c/bu with no contract, no documents and no measurement.
- `fresh_pumpkin`: 1 c/lb; `florist_recurring`: 18 per bunch (grade gate still applies).

**Exact fix.** In `src/farmbench/tools/registry/markets-specialty.ts`:
- `sample_lot`: only accept a programme that belongs to a currently `signed` contract for this farm; reject free-form `programmeId`/`contractKind` with `SPECIALTY_PROGRAMME_REQUIRED` when no signed contract exists.
- `settle_specialty_contract`: require `contractId` (or a signed contract matching the lot's persisted programme) before setting `usesPersistedGates` true; otherwise pay commodity/`settlementCents` only (no programme premium).
- Optionally gate `usesPersistedGates` on `contract !== undefined`.

**Regression tests.**
- Positive: sign a programme, sample the lot against that contract, and settle with `contractId` — expect `OK` and the documented premium.
- Negative: harvest a commodity lot with no signed contract, call `sample_lot` with `{lotId, programmeId: 'ethanol_processor'}` and then `settle_specialty_contract` — expect a refusal (`SPECIALTY_PROGRAMME_REQUIRED` or no premium), `settlementCents` equal to the base grade-cleared price only, and no programme premium in the ledger.

---

## F25-04 — High — Refuge rule is dead

**Observation (source-verified).** `refugeRequirementForSeedProduct` (`src/farmbench/engine/input-market.ts:1166`) only requires refuge when a signed contract or its programme terms carry a document id matching `/refuge/i` (`programmeRequiresRefuge`, line 1161). No entry in `SPECIALTY_PROGRAMME_TERMS` publishes such a document, and no programme lists `refuge_record`. Therefore `refugeOrderGate` always returns `{code:'OK', data:{required:false}}`; the planting `signedRefugeRequirement` is always false; and the published `refugeTerms` (20%, `order_input`) never apply.

**Exact fix.** Add a refuge-requiring programme (or add `refuge_record` to the relevant trait-programme documents) and/or derive the requirement from the ordered seed's trait protection in `src/farmbench/engine/input-market.ts#refugeRequirementForSeedProduct` rather than only from document text. Keep the published `REQUIRED_REFUGE_PCT` and `REFUGE_ENABLING_TOOL`.

**Regression tests.**
- Positive: with a signed refuge-requiring contract, `order_input` without refuge acres returns `REFUGE_REQUIRED`; with 20% attested returns `OK`, and `refugeTerms.required` is reported.
- Negative: with a short refuge share (e.g. 5/100), `order_input` returns `REFUGE_SHORTFALL`; planting a short-refuge seed returns `REFUGE_SHORTFALL`; settlement reports `failed` containing `refuge`.

---

## F25-05 — High — `settle_elevator` pays the malting premium without a contract or identity gates

**Observation (source-verified).** `src/farmbench/tools/registry/logistics.ts` (lines ~1958–1995) applies `maltingBarleySettlementCents` whenever `cropId === 'barley'` and the lot grade is `malting` or `feed`. It uses the lot's harvest report only: no signed specialty contract, no `specialtyIdentityGates`, no cleanout/isolation/off-type/refuge check, no delivery obligation. An in-spec `malting` lot (protein 9–12.5%, moisture ≤13.5%, germination ≥95%) therefore receives the +150 c/bu contract price on the elevator channel.

**Exact fix.** In `logistics.ts#settle_elevator` (or in `market-sale-paths.ts`), gate the malting branch on a signed `malting_barley` specialty contract bound to this lot AND on `specialtyIdentityGates(programmeId, identity).allMet`; otherwise price as feed/grade. Keep the feed fallback only when a contract exists and spec failed. Share one helper with `settle_specialty_contract` to prevent drift.

**Regression tests.**
- Positive: sign `malting_barley`, satisfy all identity gates, settle via `settle_elevator` — expect the malting price.
- Negative: harvest malting-grade barley with no signed contract (and with a contract whose identity gates fail) and settle via `settle_elevator` — expect the feed/grade price, not `contractPrice + 150`.

---

## F25-06 — High — Signed specialty contract gets the 0.8 contract-gated harvest haircut

**Observation (source-verified).** `applyHarvestCompletion` (`src/farmbench/engine/crop-completion-harvest.ts:1038–1049`) calls `hasOpenContractForCrop(state, crop.id)`. That helper (`src/farmbench/engine/crop-completion.ts:492`) scans only `state.market.contracts` (forward contracts) and ignores `signedSpecialtyContracts`. Because `barley` is in `CONTRACT_DISCOUNTED_CROPS`, a grower with a signed `malting_barley` specialty contract and no forward contract receives `CONTRACT_FALLBACK_FACTOR = 0.8` in `settledValueFactor` (`crop-completion-harvest.ts:1452–1455`). That 0.8 value is used as the base price by both `settle_specialty_contract` and `settle_elevator` before the malting premium is added.

**Exact fix.** Make `hasOpenContractForCrop` (or its harvest caller) also recognise a `signed` specialty contract whose programme `allowedCropIds` includes the crop (or whose programme's `programmeId` maps to the crop), including requested delivery dates. Alternatively pass an explicit `contractCovered` flag from the specialty-contract seam. Also consider whether sample-time programme labels should trigger `ipBackedContractFactor` only after a contract exists.

**Regression tests.**
- Positive: sign `malting_barley` and harvest barley without a forward contract — `harvestReport.contractFactor` should be 1 and the specialty settlement should use 450 c/bu base + 150 premium.
- Negative: no signed contract and no forward contract — `contractFactor` should remain 0.8 and the settlement/elevator should use the 0.8 base.

---

## F25-07 — High — `relicense_seed` cannot recover the stewardship gate

**Observation (source-verified).** `src/farmbench/tools/registry/inputs.ts#relicense_seed` (order 51.15) charges 50,000 cents, sets `seedLot.traitLicensed = true` via `relicenseSeedLot`, and adds `licensingReceipt`, but does not update `lot.specialtyIdentity.stewardshipAuditPassed`. `deriveIdentityRecord` still computes `savedTraitSeed = seedLot.traitLicensed === false || seedLot.specialtyIdentity.stewardshipAuditPassed === false`, so `settle_specialty_contract` returns `PLANTING_BLOCKED`, stamps the lot audit false again, and posts a second fine.

**Exact fix.** In `relicense_seed`, update the seed lot's `specialtyIdentity` with `stewardshipAuditPassed: true` (and optionally a stamped audit record) when the licence is cleared, or make `deriveIdentityRecord` prefer `seedLot.traitLicensed === true` over a stale specialty stamp. Also make the fine idempotent per seed lot (e.g. a persisted once key) so a retry cannot double-charge.

**Regression tests.**
- Positive: order saved trait seed (`savedSeed`, `traitLicensed: false`), call `relicense_seed` once, then sample and settle — expect a single 50,000-cent fine, `stewardshipAuditPassed: true`, and settlement passing the audit gate.
- Negative: call `settle_specialty_contract` before relicensing — expect `PLANTING_BLOCKED`, one fine, and a persisted audit failure.

---

## F25-08 — Medium — Specialty delivery window ignores the delivery year

**Observation (source-verified).** `settle_specialty_contract` checks only `state.clock.day < contract.deliveryDay` (`markets-specialty.ts:1127–1128`). `sign_specialty_contract` sets `deliveryYearIndex = yearIndex` or `yearIndex + 1`. A contract signed on day 300 with `deliveryDay: 240` stores `deliveryYearIndex: 1` yet is settleable immediately in year 0 (day ≥ 240). It also fails to reject a settlement before the delivery day in a different year.

**Exact fix.** Compare absolute day ordinals: `(contract.deliveryYearIndex ?? 0) * 365 + contract.deliveryDay` vs `state.clock.yearIndex * 365 + state.clock.day`, and require the current ordinal to be inside an explicit window (e.g. delivery day ± grace). Add the same check to any UI/observation projection.

**Regression tests.**
- Positive: contract `deliveryDay = 240`, current day 240 in the same year → `OK`; day 239 → `DELIVERY_WINDOW_NOT_OPEN`.
- Negative: sign on day 300 with `deliveryDay = 240` (year + 1) → settlement on day 301 of year 0 must return `DELIVERY_WINDOW_NOT_OPEN`.

---

## F25-09 — Medium — Specialty delivery misses never post

**Observation (source-verified).** `sign_specialty_contract` creates `SPEC-DELIVERY-*` with no `quantity` (`markets-specialty.ts:525`). `applyDeliveryWindowMisses` (`market-system.ts:1049`) requires `(item.quantity ?? 0) > 1e-9`, so specialty rows are never considered. `applyDeliveryWindowMisses` runs from `createMarketSystem` on the daily close (line 573); the omission means no `DELIVERY_WINDOW_MISSED` notice, no 8 c/bu penalty and no standing hit (contrary to the published general terms trap "Missed windows lose the basis and cost counterparty standing").

**Exact fix.** Either stamp `quantity: contract.committedQuantity ?? 1` (or a program field) on the specialty scheduled row, or add a dedicated specialty-contract miss sweep that inspects `signedSpecialtyContracts` whose `deliveryDay` passed with no `settledLotIds` and posts the once-keyed penalty/notice. Remove the scheduled row in `postSpecialtySettlement`.

**Regression tests.**
- Positive: sign a contract, do not settle past its delivery day; after the Night pass expect one `DELIVERY_WINDOW_MISSED`-equivalent notice, a once-keyed cash loss, and a counterparty-standing hit.
- Negative: settle before the delivery day — no miss notice or penalty; a repeat Night pass cannot post the penalty twice.

---

## F25-10 — Medium — Caller-attested seed purity and licence can pass identity gates

**Observation (source-verified).** `order_input` passes caller `purity`, `traitLicensed`, `savedSeed`, `germinationPct` and `vigor` into `placeInputOrder` and `mintOrderedSeedLot`; `seedIdentity` persists `stewardshipAuditPassed` from the caller's `traitLicensed`. A `savedSeed: true` order with `purity: 0.99` and `traitLicensed: true` is billed at `SAVED_SEED_PRICE_SHARE = 0.3` (30% of dealer price) while satisfying the off-type (`1 - purity = 0.01`) and audit gates.

**Exact fix.** Do not accept caller overrides for integrity attributes on a saved-seed order in `inputs.ts#order_input`: derive `purity`, `traitLicensed`, `certified` and `germinationPct` from the catalogue/SKU, reject a `savedSeed` order that requests dealer-grade purity or trait licensing, and make `relicense_seed` the sole writer of `traitLicensed: true`. Echo rejected keys in `ignoredArgs`.

**Regression tests.**
- Positive: a normal catalog seed order records its catalog purity and `traitLicensed: true`; identity gates use them.
- Negative: `order_input {savedSeed: true, purity: 0.99, traitLicensed: true}` must either be refused or produce a seed lot with the saved-seed defaults (purity 0.95, traitLicensed false), failing the off-type and audit gates and pricing at the saved-seed readout.

---

## F25-11 — Medium — `get_malting_n_guidance` provider schema omits `fieldId`

**Observation (source-verified).** The handler (`src/farmbench/tools/registry/observability.ts:2292`) reads `fieldId`/`field_id` to compute `soilNSupplyLbAc` from `field.soil.nitrogenKgHa`. The exported closed provider schema (from `exportToolSchemas`) contains no `field_id`/`fieldId`; it exposes `grainLotId`, `inventoryLotId`, `lot_id`, `mineralLotId`, `proteinLotId`, `seed_lot_id`, `sourceLotId`, etc. An agent following the schema cannot request field-specific soil-N guidance and silently gets the 20 lb/ac default.

**Exact fix.** Add `field_id`/`fieldId` (and `fieldId` alias handling) to the tool's declared schema / generated fallback for `get_malting_n_guidance` (e.g. in `src/farmbench/tools/input-schema-fallbacks.json` or via `schemaWithExtraArgs`), and pin it in the schema parity test.

**Regression tests.**
- Positive: `get_malting_n_guidance` with `{fieldId: 'F-001'}` returns the field's derived `soilNSupplyLbAc` (not 20).
- Negative: no `fieldId` returns the documented 20 lb/ac default and `soilNSupplyLbAc` source is labelled as default.

---

## F25-12 — Low — Orphan specialty scheduled row and tool-less deadline after settlement

**Observation (source-verified).** `sign_specialty_contract` creates `SPEC-DELIVERY-<contractId>` (`markets-specialty.ts:525`). `postSpecialtySettlement` only removes `SPEC-DELIV-*` rows (`line 1995` — `startsWith('SPEC-DELIV-')` does not match `SPEC-DELIVERY-`). After settlement the row remains in `state.scheduled`, is published by `scheduledDeadline` as `scheduled:SPEC-DELIVERY-...` with no enabling tool, and is never penalised (F25-09).

**Exact fix.** In `postSpecialtySettlement`, remove the matching `SPEC-DELIVERY-${contract.id}` row when the lot is settled (or don't create it; rely on `namedDeadlines`). Add a test that settlement leaves no scheduled row for the contract.

**Regression tests.**
- Positive: after signing and settling a specialty contract, `state.scheduled` contains no `SPEC-DELIVERY-<contractId>` row and the next observation shows no `scheduled:SPEC-DELIVERY-*` deadline.
- Negative: signing a contract without settling leaves exactly one deadline (`specialty:delivery:<id>`) and no duplicate tool-less entry.

---

## F25-13 — Low — `specialtyContractDeadlines` has no caller

**Observation (source-verified).** `src/farmbench/tools/registry/markets-specialty.ts:109` exports `specialtyContractDeadlines`; `rg` shows no caller outside its declaration. The live specialty deadline is now `namedDeadlines` (`observe-alerts.ts:856`), which resolves F25-01. Keeping the dead helper with a different contract-shape and horizon risks drift.

**Exact fix.** Remove `specialtyContractDeadlines` (and its `SpecialtyDeadline` interface if unused) or make `namedDeadlines` delegate to it.

**Regression tests.**
- Positive: a signed specialty contract appears exactly once in `buildObservation` deadlines as `specialty:delivery:<id>` with `enablingTool: settle_specialty_contract`.
- Negative: removing the dead helper must leave no duplicate `specialty:delivery:*` entry and no unused export flagged by `knip`/type checks.

---

## F25-14 — Low — Profit-lever relevance reads retired seams

**Observation (source-verified).** `src/farmbench/engine/profit-opportunities.ts` relevance for `sell_specialty_ip` reads `state.extendedSystems?.specialtyContracts?.contracts` and a flat `lot.programmeId`; the live seam is `signedSpecialtyContracts` and `lot.specialtyIdentity.programmeId`. A signed IP corn/soybean contract and sampled lot can therefore fail to surface the lever.

**Exact fix.** Read `signedSpecialtyContractsFor(state)` and `lot.specialtyIdentity?.programmeId` in `profit-opportunities.ts` (both the `specialty_sale` and `sell_specialty_ip` cases).

**Regression tests.**
- Positive: with a signed `ip_corn` contract and a lot whose `specialtyIdentity.programmeId === 'ip_corn'`, `get_profit_levers` includes the specialty sale lever.
- Negative: with no signed contract and no specialty identity, the lever is not surfaced.

---

## F25-15 — Low — Malting settlement response returns pre-malting `settlementCents`

**Observation (source-verified).** In the malting branch, `postSpecialtySettlement` is called with `settlementCents: amount` (`markets-specialty.ts:1720`) while `payableCents` and the ledger are `maltingSettlementCents`. A caller reconciling the response's `settlementCents` against `payableCents`/cash sees a mismatch.

**Exact fix.** Set `settlementCents: maltingSettlementCents` in the malting branch (keeping `contractSettlementCents` under a separate label if useful).

**Regression tests.**
- Positive: a malting-spec settlement returns `settlementCents === maltingSettlementCents === payableCents` and matches the ledger cash debit.
- Negative: a malting-failed settlement returns the feed fallback amount in both fields, not `contractSettlementCents`.

---

## F25-16 — Low — No specialty contract cancellation tool

**Observation (source-verified).** `SignedSpecialtyContract.status` supports `'cancelled'` and invariants validate it, but no tool writes it (`rg` for `status: 'cancelled'` in the markets-specialty tool finds none). An agent that signs the wrong programme or delivery window cannot recover except by settling/selling.

**Exact fix.** Add `cancel_specialty_contract` (phase `M/A/E`) that marks a signed contract cancelled, removes its `SPEC-DELIVERY` scheduled row, and publishes a `contract:...` requirement/release; or document that contracts are irrevocable.

**Regression tests.**
- Positive: cancelling a signed contract makes `settle_specialty_contract` return `UNKNOWN_CONTRACT`, removes its deadline, and prevents that programme being re-used until re-signed.
- Negative: cancelling the same contract twice is idempotent and does not post cash.

---

## F25-17 — Low — Specialty settlement accepts fractional bushel quantities

**Observation (source-verified).** `settle_specialty_contract` accepts any positive finite `quantity`; `sellSpotLot` validates discrete units (`bushels` require whole quantities). A fractional quantity on a `bu` lot can be settled through the specialty outlet but not through spot, producing a unit-integrity mismatch.

**Exact fix.** Reuse the shared lot-precision validator in `sellSpotLot` (or a shared helper) before capping/consuming quantity in `settle_specialty_contract`, returning the same precision rejection code.

**Regression tests.**
- Positive: settling 100 whole bushels on a `bu` lot succeeds; settling 0.5 on the same lot is refused with the shared precision rejection and no inventory/cash change.
- Negative: fractional kg/lb lots remain settleable through the weight-unit path (no regression to weight lots).

---

## Note on prior F25-01

The delivery-deadline gap is resolved in current source: `namedDeadlines` enumerates `signedSpecialtyContracts` and emits `specialty:delivery:<contract.id>` with `enablingTool: settle_specialty_contract`. The narrowed helper `specialtyContractDeadlines` is the only remaining zero-caller artifact (F25-13).

---

# Implementation status

Re-verified and implemented on 2026-12-31 against the current tree. Every finding in scope is **Implemented and verified**.

| ID | Severity | Status | Files / symbols changed | Test / probe evidence | Behaviour change |
|---|---|---|---|---|---|
| F25-01 | High | Verified resolved | (prior fix) `engine/specialty-contracts.ts#specialtyContractDeadlines`; `engine/observe-alerts.ts#namedDeadlines`; `tools/registry/markets-specialty.ts` re-export | `tests/unit/engine/ip-identity-preserved-settlement.test.ts` (observation/contracts), `tests/unit/engine/ip-identity-state-gates.test.ts` | none |
| F25-02 | Critical | Implemented and verified (current tree) | `engine/specialty-identity.ts#deriveIdentityRecord` reads `state.machinery.machines[].lastCleanout*`; `tools/registry/machinery-logistics.ts#cleanImplementToolEntry` `CLEANABLE_KINDS` includes `combine` | `tests/unit/engine/ip-identity-preserved-settlement.test.ts` (`planted seed chain reaches the gates and settles a capped premium` runs `clean_implement` for planter and combine, asserts `cleanoutHoursLogged === 4`, gates `allMet`, then `OK` settle) | none |
| F25-03 | Critical | Implemented and verified | `tools/registry/markets-specialty.ts#sample_lot` (explicit programme now requires signed contract; non-signed contract IDs rejected); settlement already required a contract | `tests/unit/agent-readiness-v6-identity-preserved-contract-grain-farmer.test.ts` F25-03; `tests/unit/engine/ip-identity-preserved-settlement.test.ts` (`a gate-waived lot still needs a signed contract for the premium`) | `sample_lot {programmeId}` now returns `SPECIALTY_PROGRAMME_REQUIRED` without a signed contract instead of stamping a free programme label |
| F25-04 | High | Implemented and verified (current tree) | `engine/specialty-contracts.ts#SPECIALTY_PROGRAMME_TERMS` includes `refuge_record` on IP/trait programmes; `engine/input-market.ts#refugeOrderGate`/`refugeRequirementForSeedProduct` and `inputs.ts#order_input` enforce it | `tests/unit/w4-inputs.test.ts` (7 refuge tests: required, shortfall, aliasing, persisted fallback, other-programme isolation) | none |
| F25-05 | High | Implemented and verified | `tools/registry/logistics.ts#settle_elevator` (malting branch now requires signed malting contract, open window, filed documents, `specialtyIdentityGates('malting_barley', ...).allMet`, and an unsettled lot); `engine/specialty-identity.ts` shared helper | `tests/unit/agent-readiness-v6-identity-preserved-contract-grain-farmer.test.ts` F25-05; `tests/unit/engine/malting-barley-readiness.test.ts` (positive/negative/no-window) | elevator now pays the plain graded market price and names the remedial tool when identity gates fail |
| F25-06 | High | Implemented and verified | `engine/crop-completion.ts#hasOpenContractForCrop` now also recognises a signed specialty contract; `engine/specialty-contracts.ts#signedSpecialtyContractCoversCrop` / `specialtyProgrammeCoversCrop` | `tests/unit/agent-readiness-v6-identity-preserved-contract-grain-farmer.test.ts` F25-06 | signed specialty contract now clears the 0.8 `CONTRACT_FALLBACK_FACTOR` harvest haircut for its crop |
| F25-07 | High | Implemented and verified | `tools/registry/inputs.ts#relicense_seed` clears `specialtyIdentity.stewardshipAuditPassed`, sets `traitLicensed` via `relicenseSeedLot`, once-keys the fine; `tools/registry/markets-specialty.ts#postLicenceFine` once-keyed by seed-lot key | `tests/unit/agent-readiness-v6-identity-preserved-contract-grain-farmer.test.ts` F25-07; `tests/unit/engine/ip-identity-state-gates.test.ts`; `tests/unit/engine/wave2-input-relicense.test.ts` | second `relicense_seed` call returns `alreadyLicensed`/`fineCents: 0`; audit gate passes after relicensing |
| F25-08 | Medium | Implemented and verified (current tree) | `tools/registry/markets-specialty.ts#settle_specialty_contract` compares absolute `(deliveryYearIndex * 365 + deliveryDay)` and enforces a 7-day grace; stale test updated | `tests/unit/engine/ip-identity-preserved-settlement.test.ts` (`a contract signed after its delivery day waits for the next delivery year`; late standing test within grace) | fixed stale test contract (day-10 late now closes the window) |
| F25-09 | Medium | Implemented and verified | `tools/registry/markets-specialty.ts#sign_specialty_contract` no longer creates `SPEC-DELIVERY-*`; `engine/market-system.ts#applySpecialtyDeliveryMisses` (called on Night) posts once-keyed cash loss, notice and standing hit | `tests/unit/agent-readiness-v6-identity-preserved-contract-grain-farmer.test.ts` F25-09/F25-12 | signed specialty contracts now book delivery-window misses |
| F25-10 | Medium | Implemented and verified | `tools/registry/inputs.ts#order_input` rejects saved-seed dealer-grade purity (>0.95) and trait/certified attestation; `engine/input-market.ts#mintOrderedSeedLot` forces saved purity 0.95 and `traitLicensed: false`; `placeInputOrder` audit flag derives from minted lot | `tests/unit/agent-readiness-v6-identity-preserved-contract-grain-farmer.test.ts` F25-10; `tests/unit/engine/ip-identity-state-gates.test.ts` | saved seed cannot satisfy off-type/audit gates by caller attestation; `relicense_seed` is the sole writer of `traitLicensed: true` |
| F25-11 | Medium | Implemented and verified (current tree) | `tools/registry/observability.ts#get_malting_n_guidance` schema via `schemaWithExtraArgs` includes `fieldId`/`field_id` | `tests/unit/agent-readiness-v6-identity-preserved-contract-grain-farmer.test.ts` F25-11 (provider schema) | none |
| F25-12 | Low | Implemented and verified | `sign_specialty_contract` no longer creates `SPEC-DELIVERY-<id>`; `postSpecialtySettlement` and `cancel_specialty_contract` remove any legacy row | `tests/unit/agent-readiness-v6-identity-preserved-contract-grain-farmer.test.ts` F25-09/F25-12 | no orphan deadline row after sign/settle/cancel |
| F25-13 | Low | Implemented and verified (current tree) | `engine/specialty-contracts.ts#specialtyContractDeadlines` exported and called by `engine/observe-alerts.ts#namedDeadlines`; `markets-specialty.ts` re-exports it | `tests/unit/engine/ip-identity-preserved-settlement.test.ts` observation test; `rg` shows live caller | none |
| F25-14 | Low | Implemented and verified | `engine/profit-opportunities.ts` removed retired flat `lot.programmeId` reads; reads `signedSpecialtyContracts` and `lot.specialtyIdentity.programmeId` | `tests/unit/engine/ip-identity-preserved-settlement.test.ts` (`observation publishes identity gates, samples and signed contracts` asserts `specialty_sale`/`sell_specialty_ip` levers) | none |
| F25-15 | Low | Implemented and verified (current tree) | `tools/registry/markets-specialty.ts#settle_specialty_contract` malting branch returns `settlementCents: maltingSettlementCents` | `tests/unit/engine/malting-barley-readiness.test.ts` (`out-of-spec contract settlement ...` asserts `settlementCents === payableCents`; malting settlement passes) | none |
| F25-16 | Low | Implemented and verified | `tools/registry/markets-specialty.ts#cancel_specialty_contract` (order 31.55); `engine/specialty-contracts.ts#SignedSpecialtyContract.status` widened to `'signed' \| 'cancelled'` | `tests/unit/agent-readiness-v6-identity-preserved-contract-grain-farmer.test.ts` F25-16 | cancelling a signed contract withdraws its deadline and blocks later settlement; idempotent |
| F25-17 | Low | Implemented and verified | `tools/registry/markets-specialty.ts#settle_specialty_contract` validates safe-integer quantity for non-processed lots before any mutation | `tests/unit/agent-readiness-v6-identity-preserved-contract-grain-farmer.test.ts` F25-17 | fractional bushel settlement returns `VALIDATION_ERROR` with no inventory/cash change |

Evidence classes after remediation: all findings are `source-verified` + `test-verified` (targeted bun tests listed in [verification.md](verification.md)). No full-suite, golden regeneration, or 365-day runtime probe was run.


