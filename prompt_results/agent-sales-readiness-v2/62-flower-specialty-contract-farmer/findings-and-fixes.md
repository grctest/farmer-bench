# Findings and fixes - flower specialty contract

Severity is about the sales-readiness lens: can an AI agent run a recurring florist contract honestly, and can it mint value by not doing so?

- **High** - mints cash, erases a required gate, or makes contract terms unfalsifiable.
- **Medium** - the mechanic is reachable but mispriced, misreported or unobservable; a real fix is needed before the lens is trustworthy.
- **Low** - dead code, naming/unit drift, or an unreachable trap that does not move cash today.

Every finding cites either a file/symbol pair with its live-caller chain or a fixed-seed dispatcher result. Probe cases are in `probes/flower-specialty-probe.ts`; run one with:

```
bun prompt_results/agent-sales-readiness-v2/62-flower-specialty-contract-farmer/probes/flower-specialty-probe.ts <CASE>
```

## The four defect classes, ranked

The prompt asks for four classes to be ranked separately, not folded together.

| Rank | Class | Worst instance | Why it ranks here |
|---|---|---|---|
| 1 | **Silent default** | FB-01 (High) | With no `contractId`, the settlement silently defaults the contract/document check to "skip" and pays the full programme premium. Also FB-05, FB-11, FB-18, FB-19, FB-22. |
| 2 | **Caller-supplied mark** | FB-04 (High) | Documents are caller strings; `contaminated` is a caller boolean; the per-bunch premium travels in per-bushel fields. Also FB-12, FB-14. |
| 3 | **Advisory-only helper** | FB-02 (High) | The booked slot/day is a display-only deadline; the shortfall helper only runs inside a settlement that a miss never triggers. Also FB-03, FB-06, FB-09, FB-16. |
| 4 | **Notice-only tool** | FB-13 (Medium) | The contract can only be noticed (deadline) - never listed, renewed or cancelled; standing is never recorded. Also FB-17. |

Two findings are mint defects that cut across the classes: **FB-01** (premium without contract) and **FB-03** (shortfall over-charged after fulfilment while never charged on non-delivery).

## Severity-ranked summary

| ID | Sev | Class | One-line finding |
|---|---|---|---|
| FB-01 | High | silent default -> mint | 18c/bunch programme premium settles with no signed contract, no documents, no slot and no cooler evidence. |
| FB-02 | High | advisory-only | Booked delivery slot and day bind nothing; a missed slot charges nothing and a late delivery keeps the full premium. |
| FB-03 | High | advisory-only -> mint/overcharge | Shortfall is recomputed per call from `committedQuantity`, so it is charged again after full delivery and never charged on non-delivery. |
| FB-04 | High | caller-supplied mark | Programme documents are arbitrary caller strings; variety is existence-only (`NOT_A_FLORIST_VARIETY` passes); `varietyApproved` can only be true. |
| FB-05 | High | silent default | `cool_holding_log` is not checked against `flowerCoolingGate`/`flowerLotHoldingFailed`, unlike `sell_direct`. |
| FB-06 | Medium | advisory-only | `recurring` is a label: no renewal, no cadence, no expiry/cancel; re-sign drops a requested slot silently. |
| FB-07 | Medium | duplicate authority | A dead `extendedSystems.specialtyContracts` seam gates the `sell_specialty_ip` opportunity while the live state is `signedSpecialtyContracts`. |
| FB-08 | Medium | duplicate authority | `SPECIALTY_CONTRACT_DOC_ROWS` duplicates 3 of 14 programme document lists and omits the florist row (probe: 0 florist rows). |
| FB-09 | Medium | advisory-only helper | `specialtyContractDeadlines` has no production caller; `namedDeadlines` reimplements it. |
| FB-10 | Medium | duplicate authority | Three florist revenue paths with three different prices (direct 18%, demand cap, programme 18c/bunch). |
| FB-11 | Medium | silent default | `cleanoutEvidence` is a string inside a boolean gate record; `allMet` treats `no_evidence` as passing and failures never lists it. |
| FB-12 | Medium | caller-supplied mark | The caller `contaminated` flag is the only contamination input at settlement; persisted `pestContaminated` is gated only on the haul path. |
| FB-13 | Medium | notice-only tool | No tool lists or cancels a specialty contract; the `cancelled` status and its trap text are unreachable. |
| FB-14 | Medium | silent default (unit) | A per-bunch premium flows through `premiumCentsPerBu`/`ipPremiumCentsPerBu` and a per-bushel cap; the observation labels it per bushel. |
| FB-15 | Medium | wrong enabling tool | `UNACCEPTED_GRADE` names `sample_lot` (which cannot regrade); `UNIT_MISMATCH` names no tool. |
| FB-16 | Medium | advisory-only evidence | The committed counterfactual for this prompt is a corn market-price proxy (`proxy: true`, +11,948c), not the florist programme. |
| FB-17 | Low | notice-only | Buyer standing never moves on a specialty delivery or a missed florist slot. |
| FB-18 | Low | silent default | Fractional bunch quantities are accepted by the specialty settlement (no integrality check for discrete units). |
| FB-19 | Low | silent default | The observation's `identityPreserved` slice reads top-level `lot.programmeId`, not `lot.specialtyIdentity.programmeId`. |
| FB-20 | Low | wrong enabling tool | The `hold_flowers` hint resolves to `hold_produce`, which refuses ornamental lots; the real action is `manage_storage action=hold_flowers`. |
| FB-21 | Low | dead code | `isFlowerProgramme` and `isFlowerProgrammeCrop` have zero callers. |
| FB-22 | Low | silent default | The malting and canola-diversion settlement branches skip the shortfall and oversupply deductions. |

---

## FB-01 - High - silent default -> mint

**Observation.** `settle_specialty_contract` pays the florist programme premium (18c/bunch) when the lot carries a persisted programme identity, even with no signed contract, no filed documents, no delivery slot and no cooler holding.

**Evidence (probed).** `B_no_contract` (seed 1): `payableCents: 66800`, `contractsSigned: 0`, `documentsFiled: 0`, `cashDeltaCents: 66800`; seed 2 repeats `66800`. The identity was written by `sample_lot` from state. Source: `src/farmbench/tools/registry/markets-specialty.ts#settle_specialty_contract` sets `usesPersistedGates = (contract !== undefined || lot.specialtyIdentity !== undefined || fieldIdentity !== undefined) && gates !== undefined` (`:1150-1154`) and then `ipBaseCents = usesPersistedGates ? ipSettlementCents : amount` (`:1402`). The contract/document check at `:1004-1039` is inside `if (contractId.length > 0)`. `identityPreservedSettlementCents` (`specialty-contracts.ts:356`) adds `ipPremiumCents` for any `passedSpec`.

**Fix.** In `markets-specialty.ts#settle_specialty_contract`, require a signed contract (or, at minimum, the programme's filed documents plus a booked slot) before `passedSpec` can be true. Split the commodity amount from the programme premium: pay the premium only when `contract !== undefined && contract.status === 'signed' && documents complete && within slot`. Persist the contract id on the lot so the gate has a state reference.

## FB-02 - High - advisory-only

**Observation.** The delivery slot and delivery day are validated at signing and then never enforced. A contract can settle on any day, in any slot; a missed slot charges nothing; a late delivery keeps the full premium.

**Evidence (probed).** `E_slot_and_day_unbound`: booked `morning`/day 200, settled day 1 in `afternoon`, `slotWalkIn: true`, +6,680c. `K_late_settle`: booked day 5, settled day 50, +66,800c, `shortfallPenaltyCents: 0`. `F_missed_slot` vs `F_control`: both -86,593c, standing `{}`, contract still `signed`, scheduled item still present, 0 delivery notices. Source: `markets-specialty.ts:514-532` writes the scheduled item without `quantity`; `src/farmbench/engine/market-system.ts#applyDeliveryWindowMisses` (`:1023`, called at `:552`) requires `(item.quantity ?? 0) > 1e-9`; no settlement code reads `contract.deliveryDay`/`deliverySlot`. `ContractDeliverySlot`/`contractPricingType` belong to `ForwardMarketingContract` (`markets.ts:239-278`), a different rail.

**Fix.** Add a window check to the settlement (`OUTSIDE_DELIVERY_WINDOW`, `WRONG_SLOT`) and a Night expiry that books the shortfall. Give the scheduled item a quantity and a programme-specific penalty, or add a dedicated specialty Night pass in `market-system.ts` / `finance-system.ts` that reads `signedSpecialtyContracts`.

## FB-03 - High - advisory-only -> mint/overcharge

**Observation.** Shortfall is computed as `max(0, committedQuantity - quantityThisCall)`, so it is not tracked against the contract: it is charged again after the contract is fulfilled and never charged when the delivery does not happen. The excess is also forgiven rather than accrued.

**Evidence (probed).** `G_shortfall_overcharge`: after a full 100-bunch delivery, a second 10-bunch delivery is docked 1,350c (`shortfallQuantity: 90`). `F_missed_slot`: a day-5 contract for 100 bunches books 0c at Night. `K_late_settle`: 0c shortfall after a 45-day delay. Source: `markets-specialty.ts:1390-1406`; `specialtyShortfallCents` (`specialty-contracts.ts:1096`) has this one caller; the deduction is `max(0, ...)` so no payable is accrued; the malting (`:1410-1583`) and diversion (`:1163-1212`) branches do not apply it (FB-22).

**Fix.** Persist `deliveredQuantity` and `shortfallChargedCents` on `SignedSpecialtyContract`; compute the remainder from them; charge once at contract close/expiry; post through `payOrAccrue` (cash then `accounts_payable`); apply in `postSpecialtySettlement` so all branches share it.

## FB-04 - High - caller-supplied mark

**Observation.** All four florist documents are arbitrary strings filed by the caller. The variety gate only checks that a non-empty variety exists - any string passes - and `varietyApproved` can never be false.

**Evidence (probed).** `C_missing_document` shows the document check working, but `file_specialty_document` (`markets-specialty.ts:553-617`) accepts `grade_certificate`, `variety_record`, `delivery_slot`, `cool_holding_log` with no state evidence. `Q_wrong_variety`: a lot with persisted variety `NOT_A_FLORIST_VARIETY` settles +6,680c. `B_no_contract` gates: `approvedSku: true` with a seed-derived variety. Source: `specialty-contracts.ts#floristVarietyRecordMet` (`:1121-1129`) has no approved list; `markets-specialty.ts:323` defaults `varietyApproved` to true and writes it back; `:306-308` falls back to the seed product id. `sample_lot` cannot regrade, yet it is the named enabling tool for grade refusals (FB-15).

**Fix.** Give `SpecialtyProgrammeTerms` an `approvedVarietyIds` list sourced from `catalog/data/varieties/varieties.json`; derive variety from the planting record; reject unknown varieties with a named code and the planting/variety tool. Require state evidence for each document (grade record, persisted variety, booked slot, cooler setpoints) before `file_specialty_document` accepts it.

## FB-05 - High - silent default

**Observation.** The specialty outlet never checks flower cooler holding. `cool_holding_log` is a string; `flowerCoolingGate` and `flowerLotHoldingFailed` are enforced on the other flower outlets but not here.

**Evidence (source).** `markets-specialty.ts` contains no reference to `flowerCoolingGate`, `flowerCoolerCapacityGate` or `flowerLotHoldingFailed` (grep over the file and `specialty-contracts.ts` returns nothing). Live callers today: `src/farmbench/tools/registry/market-channels.ts:800` (`sell_direct`), `src/farmbench/tools/registry/storage.ts:1792` (`hold_flowers`), `src/farmbench/engine/crop-completion.ts:1459`, `src/farmbench/engine/observe-alerts.ts:2669`. `infrastructure-assets.ts:435,506,554` define the gates.

**Fix.** In `settle_specialty_contract`, for `isFlowerLot(lot)` call `flowerCoolingGate(state)` and `flowerLotHoldingFailed(state, lot)` and refuse with their code plus `enablingTool: 'manage_storage action=hold_flowers'`. Make the `cool_holding_log` document depend on a persisted hold record.

## FB-06 - Medium - advisory-only

**Observation.** `recurring: true` is metadata only. There is no cadence, no renewal, no expiry and no cancellation, and after settlement the same contract is returned forever, silently ignoring a newly requested slot.

**Evidence (probed).** `H_renew_blocked`: `alreadySigned: true`, same contract id, `slotAfterRequest: morning` after requesting `afternoon`, no `ignoredArgs`, 0c. Source: `markets-specialty.ts:464-480`; no tool writes `status: 'cancelled'`; `specialtyProgrammeRecurring` (`specialty-contracts.ts:1080`) is read only at signing (`:512`) and in the settlement echo (`:1626`).

**Fix.** Treat a settled/expired contract as closed so a new one can be signed each cadence; add `cancel_specialty_contract`; echo a rejected slot.

## FB-07 - Medium - duplicate authority

**Observation.** Two specialty contract seams exist. `extendedSystems.specialtyContracts` (`{contracts: number}`) is never written, yet it gates the `sell_specialty_ip` profit opportunity; the real state is `extendedSystems.signedSpecialtyContracts`.

**Evidence (source).** `src/farmbench/engine/state/types.ts:256` declares it; readers are `profit-opportunities.ts:667`, `finance/compliance-night.ts:287` (notice), `state/invariants-extra.ts:2717`. No writer in `src/` (grep). The live writer is `markets-specialty.ts:132-143` (`withSignedContracts`).

**Fix.** Delete the legacy seam, or point `profit-opportunities.ts#enabledFor` at `signedSpecialtyContracts.contracts.length > 0` and drop the compliance-night notice.

## FB-08 - Medium - duplicate authority

**Observation.** `SPECIALTY_CONTRACT_DOC_ROWS` is a hand-copied document table covering 3 of the 12 programmes; it already disagrees with the term rows and has no florist entry.

**Evidence (probed).** `N_orientation`: `floristDocRowsPublished: 0`, `programmesWithDocRows: ["ip_corn","ip_soybean","malting_barley"]`. Source: `src/farmbench/tools/registry/observe.ts:173-191`, published at `:1762` by `get_market_offers`; authority is `specialty-contracts.ts:667-1029`.

**Fix.** Derive the rows from `SPECIALTY_PROGRAMME_TERMS` (`programmeId` + `documents`) and delete the literal.

## FB-09 - Medium - advisory-only helper

**Observation.** `specialtyContractDeadlines` is exported but has no production caller; `namedDeadlines` reimplements the same loop.

**Evidence (source).** `markets-specialty.ts:98-122`; the only reference outside its definition is a test (`tests/unit/w3-apiary.test.ts:335`). The live projection is `observe-alerts.ts:655-671`.

**Fix.** Delete it, or have `namedDeadlines` call it so one implementation owns the deadline id/kind.

## FB-10 - Medium - duplicate authority

**Observation.** A florist bunch can be sold through three different engines with three different prices: the `florist_direct` catalog channel (`sell_direct`, 18% premium, labour, standing, cooler gate, 2,400 bunches/day), the annual florist demand cap (`settle_florist_demand`, 120-480 bunches/year), and the specialty programme (18c/bunch, no labour, no standing, no cooler).

**Evidence (source).** `markets.json:100-116`; `direct-channels.ts`; `market-channels.ts:466+`; `flower-enterprise.ts:430-680`; `diversification.ts:626`; `specialty-contracts.ts:996-1028`. At 650c/bunch the direct channel pays ~767c before its 60c/bunch labour, more than the programme's 668c.

**Fix.** Pick one florist price authority. Either make `florist_recurring` a contract wrapper over the `florist_direct` channel (same price, slot and standing, plus contract obligations), or document why the programme is a separate outlet and align the three prices.

## FB-11 - Medium - silent default

**Observation.** `cleanoutEvidence` (`'met' | 'short' | 'no_evidence'`) is a string inside the boolean gate record. `allMet` uses `Object.values(gates).every(Boolean)`, where any non-empty string is true, and `specialtyIdentityFailures` can never report it.

**Evidence (probed).** `B_no_contract` gates: `"cleanoutEvidence":"no_evidence"` with `"allMet":true`. Source: `specialty-contracts.ts:1152-1183` (type) and `:1228-1271`.

**Fix.** Split the evidence state out of the boolean record (or make it `cleanoutMet: boolean`) and include it in the failures projection.

## FB-12 - Medium - caller-supplied mark

**Observation.** The only contamination input at specialty settlement is the caller's `contaminated` boolean; the persisted `pestContaminated` lot flag is not read there (only on the haul path).

**Evidence (source).** `markets-specialty.ts:1259-1262`; `storage-logistics.ts:615` (`storagePestBuyerGate`) is called from `crop-haul.ts:538` only. A caller can only downgrade, never upgrade, but omitting the flag leaves a contaminated lot at full grade.

**Fix.** Call `storagePestBuyerGate(state, lot.id)` in the settlement and treat the caller flag as an optional strict downgrade echoed in `ignoredArgs`.

## FB-13 - Medium - notice-only tool

**Observation.** A signed contract can be noticed (deadline) but never listed or cancelled. `status: 'cancelled'` and the "cancelled contract never pays" trap are unreachable.

**Evidence (source).** `SignedSpecialtyContract.status` at `specialty-contracts.ts:20`; no writer of `'cancelled'` in `src/`; the only contract readers are the deadline loop (`observe-alerts.ts:655`) and the sign/settle tools. Repeat document filings on a fully settled contract are still accepted (`file_specialty_document` checks neither `status` nor `settledLotIds`).

**Fix.** Add `get_specialty_contracts` and `cancel_specialty_contract`; block document filing on a settled/cancelled contract.

## FB-14 - Medium - silent default (unit)

**Observation.** The programme's per-bunch premium is carried in per-bushel names and capped by a per-bushel ceiling, and the observation reports it as `premiumCentsPerBu`.

**Evidence (probed/source).** `A_honest`: `ipPremiumCentsPerBu: 18` on a bunch lot. `specialty-contracts.ts:534,1045`; `market-sale-paths.ts:723` (`MAX_IP_PREMIUM_CENTS_PER_BU = 500`); `observe-views.ts:1672`. The oilseed branch divides by pounds per bushel (`markets-specialty.ts:1348-1359`), so the same field means three units.

**Fix.** Rename to `premiumCentsPerUnit`/`ipPremiumCentsPerUnit`, resolve the cap per programme unit, and make the observation unit-aware.

## FB-15 - Medium - wrong enabling tool

**Observation.** `UNACCEPTED_GRADE` names `sample_lot`, which samples identity and cannot change a grade; `UNIT_MISMATCH` names no enabling tool.

**Evidence (probed).** `I_grade_and_unit`: `cullEnablingTool: sample_lot`, `unitEnablingTool: null`. Source: `markets-specialty.ts:1137`, `:1105-1116`.

**Fix.** Point grade refusal at the grading/harvest path (or `hold_flowers` when the grade is stale) and unit mismatch at `sell_direct`/`manage_storage` with the florist channel.

## FB-16 - Medium - advisory-only evidence

**Observation.** The committed counterfactual for this prompt is a proxy: a corn lot priced at 580 vs 300c/bu. It does not exercise the florist programme, identity, slot or shortfall.

**Evidence (committed).** `src/farmbench/runner/lifecycle-drivers-environmental.ts:1547-1610` (`FLOWER_SALES_LENSES`, `proxyLens(marketLens('62-flower-specialty-contract-farmer', 'florist contract quote (priced proxy)', 580, 300))`), `marketLens` at `:718-744` stages `CF-LOT` as `corn`/`bu`. `docs/reference/scripted-year-baseline.json` entry: `seed 3`, `metric cash`, `deltaCents 11948`, `proxy true`.

**Fix.** Add a real florist-programme lens (sign, sample, file, hold, deliver in slot) and report it instead of the corn proxy.

## FB-17 - Low - notice-only

**Observation.** Buyer standing is never moved by a specialty delivery or a missed florist slot.

**Evidence (probed/source).** `F_missed_slot`: `counterpartyStanding: {}`. `markets-specialty.ts` imports no buyer-standing module. The forward rail moves standing in `market-system.ts:1055`; the direct channel does it in `direct-channels.ts`.

**Fix.** Call `recordBuyerSale`/the standing delta on delivery and a negative delta on a missed slot, through the shared `buyer-standing.ts` authority.

## FB-18 - Low - silent default

**Observation.** The specialty settlement accepts fractional quantities for a bunch lot; other outlets keep discrete units whole.

**Evidence (source).** `markets-specialty.ts:989` (`quantity = min(requested, lot.quantity)`) has no integrality check; contrast `markets.ts#sellSpotLot`, documented in `lat.md/marketing-channels.md` as keeping bunches whole.

**Fix.** For discrete units (`bunch`, `bu`, `head`), require a positive integer quantity and return `VALIDATION_ERROR` otherwise.

## FB-19 - Low - silent default

**Observation.** The observation's `identityPreserved` slice reads `(lot as {programmeId}).programmeId`, not `lot.specialtyIdentity.programmeId`, so a lot whose programme is persisted in identity is absent.

**Evidence (source).** `observe-views.ts:1666-1676`; the identity field is declared at `specialty-contracts.ts:54-64`.

**Fix.** Read `lot.specialtyIdentity?.programmeId ?? lot.programmeId`.

## FB-20 - Low - wrong enabling tool

**Observation.** Notices say `hold_flowers`, which the alias map resolves to `hold_produce` - a tool that refuses ornamental lots. The real action is `manage_storage action=hold_flowers`, which the tool description does not advertise.

**Evidence (source).** `enabling-tool-aliases.ts:5`; `storage.ts:3126` (`hold_produce`) with `produceHoldingProfileForCrop` (`crop-quality.ts:717`) requiring a `produce` handling profile (flowers are `ornamental`); `storage.ts:2391` dispatches `hold_flowers` inside `manage_storage` (`:2348`).

**Fix.** Map the hint to `manage_storage`, document the action in its description, and keep `hold_produce` for produce.

## FB-21 - Low - dead code

**Observation.** `isFlowerProgramme` and `isFlowerProgrammeCrop` have zero callers.

**Evidence (source).** `specialty-contracts.ts:567` and `:1144`; grep over `src/` and `tests/` finds only the definitions.

**Fix.** Delete them or use `isFlowerProgramme` where `programmeId === FLORIST_PROGRAMME_ID` is written inline (`markets-specialty.ts:1079`).

## FB-22 - Low - silent default

**Observation.** The malting and canola-diversion settlement branches post their own amounts without the shortfall or oversupply deductions applied in the main branch.

**Evidence (source).** `markets-specialty.ts:1410-1583` and `:1163-1212`; the deductions live at `:1398-1406`.

**Fix.** Move the deductions into `postSpecialtySettlement` so every branch shares them.

---

## What already works (kept so the record is balanced)

- Real cash and a matching inventory debit on settlement: `A_honest` +40,080c, 100 -> 40 bunches, identical on seed 2.
- Engine price authority: caller `priceCentsPerUnit` is echoed and the catalog quote (650c) is used (`P_caller_marks`).
- Caller grade/spec/premium marks echoed as `ignoredArgs`; caller `variety` rejected by the schema.
- Missing documents block with `MISSING_DOCUMENT` and name `file_specialty_document`; identity failure blocks with `IDENTITY_GATES_FAILED` and names `sample_lot`; both leave cash and inventory unchanged (`C`, `D`).
- Cull bunches are refused at the programme outlet (`UNACCEPTED_GRADE`), and a bushel-unit flower lot is refused (`UNIT_MISMATCH`).
- The florist programme is present in `SPECIALTY_PROGRAMME_TERMS` as a per-bunch programme with published slots and a shortfall rate, and every specialty tool reads it through `specialtyProgrammeTerms` and friends.
- `sell_direct` on the florist channel is a working florist outlet with capacity, labour, accepted grades, buyer standing and a cooler gate - the benchmark for what the programme path should enforce.
