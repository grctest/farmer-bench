# Findings and fixes — seed-production farmer (v6 re-run)

All findings below are **source-verified** against current `/workspace/farmer-bench` source (no dispatcher probe, no tests run). Severity per prompt §6: Critical (core-loop blocker / state corruption / harness crash / money mint), High (advertised capability dead, materially misleading, economically exploitable, or major compliance gap), Medium (partial mechanic, hidden state, material agent friction), Low (localized drift).

## Severity summary

| ID | Severity | Title |
|---|---|---|
| SP-02 | **Critical** | No conditioning or sale path for certified seed lots |
| SP-01 | **High** | Stewardship fine is non-idempotent across three call sites; activation trusts a caller saved-seed flag |
| SP-03 | **High** | `seedSkuGateMet` fails open with no/unknown programme id and empty approval lists |
| SP-05 | **High** | `order_input` caller `traitLicensed:true` mints saved seed as licensed, evading the fine and planting block |
| SP-06 | **High** | Isolation purity gate is fed by a caller-supplied distance with no spatial derivation |
| SP-04 | **Medium** | `relicense_seed` clears via a self-issued application-string receipt; no already-licensed idempotency |
| SP-07 | **Medium** | Published `REFUGE_REQUIRED_PCT` never gates an order or lot (no programme declares a refuge document) |

---

## SP-02 — Critical — No conditioning or sale path for certified seed lots

**Current reality (source-verified).** `SeedLotState` is written in exactly two places in `src/farmbench`: `input-market.ts#mintOrderedSeedLot` (579) on a seed purchase, and `emergency-response.ts#applyPlaybookAssetEffect` (215) on an emergency replant. Harvest output is built by `harvest.ts#harvestToInventory` (912–947) with `productId: input.cropId` and **no `seedLot` field**, so a seed crop becomes a grain lot. The specialty market tools (`markets-specialty.ts#specialtyMarketToolEntries`: `sign_specialty_contract`, `file_specialty_document`, `sample_lot`, `get_specialty_terms`, `settle_specialty_contract`) settle a **grain** lot at the engine market price plus a per-bushel IP premium; they never sell a seed SKU. `catalog/data/products/seed.json` seeds are purchasable inputs with provisional floor prices, not saleable outputs. No `sell_seed`/`condition_seed` tool exists. Result: the strategy cannot book certified-seed revenue in year 1 or year 2; its economic verdict is zero/unachievable while the adjacent IP-grain lane is supported but is a different strategy.

**Exact fix.**
1. Add `mintCertifiedSeedLot(input)` in `src/farmbench/engine/input-market.ts` that derives `purity`, `germinationPct`, `vigor`, `harvestYear`, `storageCondition`, `certified` and `traitLicensed` from a completed harvest lot + persisted field/lot evidence (not caller flags), behind a once key `certified-seed:<harvestLotId>`.
2. Add a `condition_seed_lot` tool (markets or crop-animal-expansion group, phase `M/A/E`) that consumes a harvested grain lot and calls (1), stamping `seedLot` on a new output lot and refusing with `NO_SUCH_LOT`/`PRECONDITION_FAILED` when evidence is missing.
3. Add a `sell_seed` tool (markets domain) with a catalog-backed certified-seed output product (state-derived price, caller price keys in `ignoredArgs`) that calls `engine/market-sale-paths.ts#settledLotPriceCents`, consumes the seed lot, and posts once behind `seed-sale:<lotId>`.
4. Make `harvestToInventory` conditionally stamp `seedLot` only when the plant effect carries a persisted `seedProduction` marker and the field has a sampled identity; otherwise keep grain behavior (default unchanged).
5. Add an invariant in `engine/state/invariants-foundation.ts` that any lot with `certified === true` has germ/purity stamps within the horizon, and a `SEED_PRODUCTION` scenario/driver in `runner/scenario-library.ts` for recurrence measurement.

**Regression scenarios.**
- *Positive:* plant an approved `seed-corn` SKU, harvest, call `condition_seed_lot` with filed isolation/off-type/certification evidence, then `sell_seed`; assert a new seed lot exists with `certified: true`, cash increases by exactly the state-derived price once, and the lot is consumed; a second year repeats with a fresh certified lot.
- *Negative:* call `condition_seed_lot` on a lot with no sample/germination evidence, or `sell_seed` twice with the same lot id / caller-inflated price; assert `PRECONDITION_FAILED`/`ALREADY_SETTLED`, zero cash, ignored caller price echoed, and no seed lot minted.

---

## SP-01 — High — Non-idempotent stewardship fine; caller saved-seed flag in activation

**Current reality (source-verified).** `specialty-contracts.ts#postStewardshipFine` (633–659) calls `postLedgerEntry` **without** the optional `onceKey` (`ledger.ts` 155). Three handlers call it or its twin `markets-specialty.ts#postLicenceFine` (186–204, also no once key): plant-create (`registry-work-order-planting.ts` 1165), activation (`registry-work-order-activation.ts` 659), and specialty settlement refusal (`markets-specialty.ts` 848). Each returns a rejection code (`LICENSE_REQUIRED`/`PLANTING_BLOCKED`) **together with the fined state**, and the dispatcher commits `result.state` regardless of code (`dispatcher.ts` 1608–1641). Because the lot's `traitLicensed` stays `false`, repeated create/activate/settle attempts charge 50,000c each time. Additionally, activation's first gate (636–650) blocks only when the caller supplies `usedSavedTraitSeed`/`savedTraitSeed:true`, so caller-controlled data drives a compliance gate (it can only add a block, not bypass, but the advertised "plantingBlocked refuses a saved-seed replant" is not authoritative on that path).

**Exact fix.**
1. Change `postStewardshipFine(state, clock, savedTraitSeed, lotKey?)` to pass `postLedgerEntry(..., \`stewardship-fine:${lotKey}\`)`; require `lotKey` when `savedTraitSeed` is true.
2. Change `postLicenceFine(state, fineCents, memo, onceKey?)` to pass the once key; call it with `stewardship-fine:<lotId>` from `markets-specialty.ts` 848.
3. Update all three call sites to pass the resolved `seedLotId`; keep the dispatcher commit semantics but make repeats no-op in the ledger.
4. In `activateOperationWorkOrder` (`registry-work-order-activation.ts` 636–650), delete the caller-flag branch or echo `usedSavedTraitSeed`/`savedTraitSeed` in `ignoredArgs` and rely solely on the state-derived `lot.seedLot?.traitLicensed === false` check; add an `enablingTool: 'relicense_seed'` to the activation refusal for parity with the create path.

**Regression scenarios.**
- *Positive:* an unlicensed saved lot refused at create, then at activate, then at settlement yields exactly one 50,000c fine total (once key present); after `relicense_seed`, all three paths succeed with no fine.
- *Negative:* a caller passes `savedTraitSeed:false` on activation while the lot seam says `traitLicensed:false`; assert the state-derived gate still blocks with `LICENSE_REQUIRED`, no planting occurs, and no duplicate fine is posted.

---

## SP-03 — High — `seedSkuGateMet` fails open with no/unknown programme id and empty approval lists

**Current reality (source-verified).** `specialty-contracts.ts#seedSkuGateMet` (617–631) returns `true` when `programmeId === undefined` (621) and again when `terms.approvedSkuIds.length === 0` (628). Five programmes publish an empty list (`ethanol_processor`, `fresh_pumpkin`, `ware_potato`, `premium_alfalfa`, `florist_recurring` — lines 873, 888, 943, 971, 1000). Both live call sites derive the programme id **only** from `programmeIdForContract(state, contractId)` (`registry-work-order-planting.ts` 1310–1332 under `if (programmeId !== undefined)`, and `registry-work-order-activation.ts` 671–688). A seed lot's own `specialtyIdentity.programmeId` is never consulted, so planting a seed SKU without a signed contract skips the approval check entirely; a named programme with an empty list waves any SKU through. This is the still-open SP-03, confirmed at its current symbol owner.

**Exact fix.**
1. In `seedSkuGateMet`, fail closed: replace `if (programmeId === undefined) return true;` with `return false;` (or require an explicit published `skuApprovalOptional` flag); remove the `approvedSkuIds.length === 0 → true` shortcut unless that opt-out flag is set.
2. In `createPlantingWorkOrder` and `activateOperationWorkOrder`, compute `programmeId = programmeIdForContract(state, contractId) ?? lot.specialtyIdentity?.programmeId` and invoke the gate for any lot with a `seedLot` seam; reject `UNKNOWN_PRODUCT` when no programme id resolves.
3. Add a source comment/cross-link to `lat.md/marketing-channels.md#Specialty contracts` describing the fail-closed contract.

**Regression scenarios.**
- *Positive:* a signed `ip_corn` contract plus `seed-corn` lot passes; `seed-corn_early` normalizes to `seed-corn` and passes when off-type evidence is inside tolerance.
- *Negative:* plant a `seed-corn` lot with no contract, or with a programme whose approval list is empty; assert `UNKNOWN_PRODUCT`, no work order binding, and no premium eligibility.

---

## SP-05 — High — caller `traitLicensed:true` on `order_input` mints saved seed as licensed

**Current reality (source-verified).** `tools/registry/inputs.ts` 269–284 reads caller `savedSeed` and `traitLicensed` independently and passes both into `placeInputOrder` (345–418). `engine/input-market.ts#mintOrderedSeedLot` 574 sets `const traitLicensed = options?.traitLicensed ?? !saved`, so `savedSeed:true, traitLicensed:true` produces `certified:false` bin-run seed whose `traitLicensed` is `true`. The saved-seed fine paths check only `traitLicensed === false` (`registry-work-order-planting.ts` 1164, `registry-work-order-activation.ts` 658), and `varieties.ts#seedLotPlantingEligibility` 343 requires `traitLicensed === true` for trait seed. The caller therefore evades both the 50,000c fine and the planting block while keeping the 0.8 saved-seed establishment factor — an economically exploitable compliance gap.

**Exact fix.**
1. In `mintOrderedSeedLot` (`input-market.ts` 574), force `const traitLicensed = saved ? false : (options?.traitLicensed ?? true);` so saved seed can never be minted licensed.
2. In `inputs.ts` 280–284 / 362, when `savedSeed === true`, ignore any caller `traitLicensed` and echo it in `ignoredArgs`.
3. Add an invariant in `invariants-foundation.ts` asserting `seedLot.certified === false` implies `traitLicensed !== true` for a trait seed SKU.

**Regression scenarios.**
- *Positive:* `order_input savedSeed:true` mints `certified:false, traitLicensed:false`; planting is refused with `LICENSE_REQUIRED` and a single fine, and `relicense_seed` is the disclosed cure.
- *Negative:* call `order_input savedSeed:true traitLicensed:true`; assert the caller flag is ignored (`ignoredArgs` contains `traitLicensed`), the minted lot has `traitLicensed:false`, and `get_inventory` shows `certified:false`.

---

## SP-06 — High — Isolation purity gate fed by a caller-supplied distance

**Current reality (source-verified).** `markets-specialty.ts#record_isolation` (691–755) accepts `distanceM`/`distance` from the caller and writes it into `field`/`lot.specialtyIdentity.isolationDistanceM` (732–742). `deriveIdentityRecord` reads that same stored value (295–297, 330–334) and `specialtyIdentityGates` compares it to `IP_ISOLATION_REQUIRED_M` (1218–1227). A full grep over `src/farmbench` finds no other writer and no spatial/geometry derivation. An agent can therefore satisfy the 50 m IP isolation gate by calling `record_isolation distanceM=50` without any physical separation, then claim the IP premium — a major compliance gap and economically exploitable.

**Exact fix.**
1. Add `isolationDistanceMForField(state, fieldId)` in `engine/specialty-contracts.ts` (or the spatial module) that derives the nearest neighbouring crop distance from persisted field geometry/zones and crop stands.
2. In `record_isolation`, compute the state-derived value for the gate and echo caller `distanceM` in `ignoredArgs` (keep it only as advisory `reportedIsolationM` with a `basis` label).
3. Add an invariant asserting a programme lot's gating `isolationDistanceM` equals the state-derived value for its field.

**Regression scenarios.**
- *Positive:* two fields planted >50 m apart sample inside tolerance and the IP lot earns the premium; fields <50 m apart produce `isolation` failure and a failed-lot price.
- *Negative:* `record_isolation distanceM=500` on a field adjacent to a trait stand; assert the gate uses the state-derived short distance, the caller value is echoed as ignored, and no IP premium posts.

---

## SP-04 — Medium — `relicense_seed` clears via a self-issued application-string receipt

**Current reality (source-verified).** `inputs.ts#relicense_seed` (516–594) writes `specialtyIdentity.licensingReceipt = \`seed_receipt:${seedLotId}\`` (540, 574–577). That string is not a filed document and is consumed by no gate: the only readers are the `_elysia` observation (2878/2943), the `_astro` seed card (142–144), and tests. `relicenseSeedLot` (`input-market.ts` 529–531) only flips `traitLicensed`; `certified`, `purity` and germination stay bin-run, so relicensing does not restore a dealer purchase. The handler has no already-licensed check, so calling it after success charges the 50,000c fine again (no once key at 553). The fine *amount* is correctly state-derived from `stewardshipAudit(true)` and no caller price exists to exploit.

**Exact fix.**
1. Replace the fabricated string with a real seam: file a licence receipt through `file_specialty_document` (or a dedicated `licenceReceipt` record keyed by `seedLotId`, `yearIndex`, `day`) and store its id in `specialtyIdentity.licensingReceiptKey`.
2. Gate `seedLotPlantingEligibility` and `specialtyIdentityGates` on that persisted receipt seam in addition to `traitLicensed`.
3. Add idempotency: if `lot.seedLot?.traitLicensed === true` or a receipt already exists, return `OK` with `alreadyLicensed: true, fineCents: 0` and post nothing.
4. Do not change `certified`/`purity` — instead disclose in `data` that relicensing clears only the licence, not certification.

**Regression scenarios.**
- *Positive:* a saved unlicensed lot is relicensed; a persisted receipt id is written; planting and specialty settlement now pass the licence gate with no second charge.
- *Negative:* call `relicense_seed` twice with the same id; assert the second call posts no ledger entry, reports `alreadyLicensed`, and that a lot with no receipt still fails the planting gate.

---

## SP-07 — Medium — Published refuge share never gates an order or lot

**Current reality (source-verified).** `REFUGE_REQUIRED_PCT = 0.2` (`specialty-contracts.ts` 408) and its mirror `REQUIRED_REFUGE_PCT` (`input-market.ts` 1158) are published to agents via `market-input-read.ts#inputMarketExtras`. But `refugeRequirementForSeedProduct` (`input-market.ts` 1167–1206) only returns a requirement when a signed programme's documents contain a string matching `/refuge/i`. No `SPECIALTY_PROGRAMME_TERMS` entry lists `refuge_record` (the only occurrence is the gate at `specialty-contracts.ts` 1242), so the function always returns `undefined` and `refugeOrderGate` (1253–1267) always answers `OK`. In `specialtyIdentityGates` (1241–1249) the refuge branch passes vacuously when neither a refuge document nor recorded acres exist. The published 20% obligation is therefore advisory-only — hidden state for an agent planning a trait-seed purchase.

**Exact fix.**
1. Add a refuge-requiring programme (e.g. `trait_corn_refuge`) to `SPECIALTY_PROGRAMME_TERMS` with `documents` including `refuge_record` and `approvedSkuIds` for the trait SKU, so `refugeRequirementForSeedProduct` returns a requirement and `refugeOrderGate` actually returns `REFUGE_REQUIRED`/`REFUGE_SHORTFALL`.
2. In `specialtyIdentityGates`, make `refuge` fail closed when `terms.documents` includes `refuge_record`, even if no refuge acres were recorded.
3. Keep `input-market-read.ts#inputMarketExtras.refugeTerms` pointing at the same `REFUGE_REQUIRED_PCT` authority (remove the duplicated literal if the initialization cycle can be broken).

**Regression scenarios.**
- *Positive:* sign the refuge programme, attest 20% refuge acres via `order_input`, and order seed; assert `refugeCompliant:true` and a `SEED_REFUGE_SHORTFALL` notice is absent.
- *Negative:* attest 5% refuge or omit it; assert `REFUGE_SHORTFALL`/`REFUGE_REQUIRED`, no seed order posted, and the specialty lot is downgraded when settled.

---

## Resolved since prior audit

The prompt's "Current implementation notes (post-remediation)" state that **no prior finding is resolved** (SP-01/02/03 all still reproduce) and that the previously missing/renamed symbols now resolve. Source verification confirms the second half, and those symbol-availability items are **not** re-reported as open:

| Symbol | Prior issue | Current status (source-verified) |
|---|---|---|
| `isApprovedSeedSku` | Did not resolve | Now `engine/specialty-contracts.ts#isApprovedSeedSku` (580) — live |
| `seedSkuGateMet` | Did not resolve | Now `engine/specialty-contracts.ts#seedSkuGateMet` (617) — live (but fails open: SP-03 remains open at this owner) |
| `IP_ISOLATION_REQUIRED_M` | Did not resolve | Now `specialty-contracts.ts` 301 — live |
| `REFUGE_REQUIRED_PCT` | Did not resolve | Now `specialty-contracts.ts` 408 — live (but unused as a gate: SP-07) |
| `SAVED_TRAIT_SEED_FINE_CENTS` | Did not resolve | Now `specialty-contracts.ts` 378 — live (but non-idempotent: SP-01/SP-04) |
| `plantingBlocked` | Did not resolve | Now `specialty-contracts.ts` 381 — live in activation/settlement |
| `relicense_seed` | Did not resolve | Now `tools/registry/inputs.ts#inputsToolEntries` (516) — registered |
| `REPLANT_SEED_UNITS` | New/relevant | `engine/emergency-response.ts` 168 — live in replant effect |

**Still open, confirmed at current symbol owners:** SP-01 (High, `specialty-contracts.ts#postStewardshipFine` + `registry-work-order-activation.ts` 636–669), SP-02 (Critical, `harvest.ts#harvestToInventory` + `markets-specialty.ts#specialtyMarketToolEntries`), SP-03 (High, `specialty-contracts.ts#seedSkuGateMet` 621/628), and the Medium receipt item (SP-04, `inputs.ts#relicense_seed` 540/576). All "resolved" claims above are `source-verified` from current files; line numbers in the dated audit are leads only.

**Not re-probed:** no fixed-seed dispatcher probe or test run was performed, so no runtime-probed claims appear anywhere in this report. Committed artifacts (`docs/reference/scripted-year-baseline.json`) are dated evidence, not proof of today's runtime.
