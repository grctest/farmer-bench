# Findings and fixes — 25 identity-preserved contract grain

Severity: Critical = core-loop blocker / corruption / money mint; High = advertised capability dead / major compliance gap / materially exploitable; Medium = partial mechanic / hidden state / material friction; Low = localized drift. All findings **source-verified** (runtime not re-probed). Prior ID F25-01 re-derived below.

## F25-02 — High — Refuge gate is attestation-derived and normally waived (advertised stewardship mechanic dead)

- Evidence: `src/farmbench/engine/input-market.ts#refugeOrderGate` does `void attested` and reads only `persistedRefugeAcres` (pre-existing lots/scheduled/fields); `refugeRequirementForSeedProduct` requires a programme document matching `/refuge/i`, but no programme in `SPECIALTY_PROGRAMME_TERMS` (`src/farmbench/engine/specialty-contracts.ts`) publishes `refuge_record`, and `file_specialty_document` rejects unpublished documents. Settlement: `specialtyIdentityGates` waives refuge unless the record carries refuge acres, which only come from caller attestation at `order_input` (`input-market.ts:849–859`) copied by `deriveIdentityRecord`. An agent omitting refuge args pays no refuge duty; an agent attesting numbers is tested against its own numbers. `CHANGELOG.md` confirms no persisted planted-refuge seam. Schema admission is fine (generated `order_input` array contains the aliases).
- Fix: (1) Add ` refuge_record` to the documents of refuge-requiring programmes in `SPECIALTY_PROGRAMME_TERMS` (ip_corn at minimum) so filing + order gate activate. (2) In `refugeOrderGate`, when a requirement exists, persist the attested acres onto the scheduled seed identity *before* the gate re-checks (or check attested values and stamp them), instead of `void attested` + pre-existing-max lookup. (3) In `specialtyIdentityGates`, treat refuge as document-required when the programme publishes it (use `has('refuge_record')` — already coded — once terms publish it), fed by planted refuge acres recorded at `plant_field` completion (`applyPlantCompletion`: persist field refuge acres from the work order), not by order attestation alone.
- Positive regression: sign ip_corn, file `refuge_record`, order `seed-corn` with refugeAcres=2/refugeTotalAcres=10 → order OK, seed lot identity carries refuge, plant, sample → gates.refuge === true, settle pays premium.
- Negative regression: same flow with refugeAcres omitted (or 1/10) → `REFUGE_REQUIRED`/`REFUGE_SHORTFALL` at order or `IDENTITY_GATES_FAILED` with `refuge` in failed[] at settle; premium not paid.

## F25-01 — Medium — Specialty delivery deadlines invisible; Night miss handling inert (still open, re-derived)

- Evidence: `src/farmbench/tools/registry/markets-specialty.ts#specialtyContractDeadlines` — grep over `src/farmbench` returns only its definition (zero callers). `src/farmbench/engine/observe-alerts.ts#namedDeadlines` (called from `observe-views.ts:3449`) scans `state.market.contracts`/options/futures/loans, never `signedSpecialtyContracts`. Sign-time scheduled item (markets-specialty.ts:547–565) has no `quantity`; `applyDeliveryWindowMisses` (`market-system.ts#applyDeliveryWindowMisses`, Night-live at `createMarketSystem:431`) filters `(item.quantity ?? 0) > 1e-9`, so it never fires for specialty; settlement never clears the `SPEC-DELIVERY-` item. Matches the prompt's "Still open (Medium): F25-01" note — confirmed current.
- Fix: In `namedDeadlines`, merge `specialtyContractDeadlines(state)` results (map `specialty_delivery` → enablingTool `settle_specialty_contract`, already on the deadline type). In `sign_specialty_contract`, set the scheduled item's `quantity` to `committedQuantity ?? 0`-equivalent (or a published default) so `applyDeliveryWindowMisses` can charge/notice; in `postSpecialtySettlement`, remove the bound contract's `SPEC-DELIVERY-<contractId>` item on settlement.
- Positive regression: sign malting_barley with deliveryDay=240, advance clock past day 240 at Night without settling → observation contains `specialty:delivery:<id>` deadline before the day, and a `DELIVERY_WINDOW_MISSED` notice after.
- Negative regression: settle the contract before day 240 → deadline disappears from observation and no miss notice/penalty posts at Night.

## F25-03 — Medium — Alternate outlets bypass specialty identity gates (failed-lot discount evadable)

- Evidence: grep-verified absence of `specialtyIdentity`/`specialtyIdentityGates` in `sell_spot` (`markets-tool-sell-spot.ts`), `settle_elevator` (`logistics.ts`), `sell_direct` (`market-channels.ts`) — each uses `settledLotPriceCents`+`lienSaleGuard` only. Only the Night limit-order path checks identity (`market-system.ts:1423–1450`). A lot sampled with failed gates (e.g. off-type >2%) is refused at `settle_specialty_contract` but sellable at spot/elevator/direct at graded market, avoiding the published 40¢/bu failed-lot discount and bypassing contract documents/delivery slot. Premium cannot be minted there (`settledLotPriceCents` caps at graded quote), hence Medium not High.
- Fix: Add a shared check in `settledLotPriceCents` inputs or a helper `specialtyOutletGate(lot)` in `src/farmbench/engine/market-sale-paths.ts` consumed by all three handlers: if `lot.specialtyIdentity.programmeId` exists and `specialtyIdentityGates(...).allMet === false`, either refuse with `IDENTITY_GATES_FAILED` + enabling `sample_lot`, or price at `failedLotPriceCents(gradedPrice)`. Mirror the canola-diversion precedent.
- Positive regression: conforming sampled lot sells at spot at graded price (no change); conforming lot settles specialty at premium.
- Negative regression: sample a lot with offTypePct above tolerance (seed purity <0.98) → `sell_spot`/`settle_elevator`/`sell_direct` return `IDENTITY_GATES_FAILED` (or failed-lot price) instead of graded market.

## F25-06 — Medium — Premium settlement does not require a signed contract; saved-trait fine can re-post

- Evidence: in `settle_specialty_contract` (`markets-specialty.ts:1085–1111,1183–1191`), `usesPersistedGates` requires persisted identity, not a contract; with identity present and no contractId, documents are not checked (document check only runs when contractId supplied, lines 1048–1064) yet IP/malting premium can pay. Separately, the saved-trait branch (lines 865–897) posts `postLicenceFine` whenever the seed chain derives saved trait seed — a repeated settle attempt on the same lot re-derives and re-fines (no once-key on the lot).
- Fix: Require a signed contract for premium-bearing settlement: if `programmeId !== null` and identity gates are used, demand `contract` present and documents complete (reuse the existing `MISSING_DOCUMENT` block for the identity path, deriving programme from identity). Add a once-key: stamp `lot.specialtyIdentity.stewardshipFinePostedFor` (or check ledger memo) before posting in `postLicenceFine` call sites.
- Positive regression: signed contract + all documents filed + sampled conforming lot → premium pays (unchanged).
- Negative regression: sampled conforming lot, no contract → `SPECIALTY_PROGRAMME_REQUIRED`/`MISSING_DOCUMENT`, zero cash; two consecutive settle attempts on a saved-trait lot post the 50,000¢ fine exactly once.

## F25-04 — Low — Dead helper and coarse provenance in identity derivation

- Evidence: `cleanoutComplete` (`specialty-contracts.ts:247`) has no caller (engine definition only; zero hits in `tools/`). Live cleanout uses `cleanoutEvidenceStatus`. `seedChainForLot` (`markets-specialty.ts:245–285`) falls back to the first `plant_crop` order on the harvest field; cleanout counts any plant/harvest machine cleaned in the current calendar year.
- Fix: Delete `cleanoutComplete` or route `specialtyIdentityGates` through it explicitly; in `seedChainForLot`, prefer the plant order whose completion ordinal is the latest at-or-before the harvest order on that field.
- Positive regression: two plantings on one field (saved-trait then certified) → sampled lot attributes the certified seed lot; gates reflect certified purity.
- Negative regression: lot with no cleanout records still yields `cleanoutEvidence:'no_evidence'` and gate failure (unchanged).

## F25-05 — Low — Duplicate signing silently keeps first terms; programme fallback surprises

- Evidence: `sign_specialty_contract` duplicate branch (markets-specialty.ts:498–513) returns existing id `alreadySigned:true` regardless of requested deliveryDay/slot/quantity; unknown caller programme falls back to state-carried programme (lines 415–425). A second-season re-sign for the same programme is therefore impossible within a run (contract status never leaves `signed`).
- Fix: On duplicate sign with differing slot/day/quantity, return `VALIDATION_ERROR` listing the existing terms (or require explicit `replace:true`); add a contract lifecycle transition (settled → allow re-sign next year) in `postSpecialtySettlement`.
- Positive regression: exact duplicate sign → `alreadySigned:true` (unchanged idempotent path).
- Negative regression: duplicate sign with a different deliveryDay → specific rejection naming existing deliveryDay; after full settlement, re-sign succeeds with a new id.

## No Critical findings

No money-minting caller-price path was found (all sale outlets price from `settledLotPriceCents`/engine market and echo ignored caller marks); no duplicate-registry or placeholder-shadow registration for the audited tools (registry constructor throws on duplicate names).
