# Findings and fixes — identity-preserved / malting-barley contract grain farmer

Severity scale (prompt §6): Critical = core-loop blocker / state corruption / harness crash / money mint; High = advertised capability dead, materially misleading, economically exploitable, or major compliance gap; Medium = partial mechanic, hidden state, material agent friction; Low = localized schema/document/helper drift.

All findings below are **source-verified** against current `src/farmbench`. No `runtime-probed` claim is made.

## Ranking

| ID | Severity | Title | Primary symbol |
|---|---|---|---|
| F25-02 | High | Non-specialty sale outlets do not enforce persisted identity gates | `market-sale-paths.ts#settledLotPriceCents`, `markets-tool-sell-spot.ts#sell_spot` |
| F25-01 | Medium | `specialtyContractDeadlines` has no caller (dead helper); core deadline gap fixed elsewhere | `markets-specialty.ts#specialtyContractDeadlines` |
| F25-03 | Medium | Specialty delivery rows carry no quantity, so Night delivery misses never fire | `markets-specialty.ts#sign_specialty_contract`, `market-system.ts#applyDeliveryWindowMisses` |
| F25-04 | Medium | Refuge compliance rests on a seed-order attestation with no planted-refuge seam | `input-market.ts#refugeOrderGate`, `registry-work-order-planting.ts#createPlantingWorkOrder` |
| F25-05 | Medium | Cleanout evidence reads the sprayer-hygiene seam and ignores trailer-bed cleanout | `markets-specialty.ts#deriveIdentityRecord`, `crop-haul.ts#recordTrailerBedCleanout` |
| F25-06 | Low | `sample_lot` sample identity is re-derived at settlement (persisted sample cosmetic) | `markets-specialty.ts#deriveIdentityRecord` |

---

## F25-02 — High — Non-specialty sale outlets do not enforce persisted identity gates

**Finding (source-verified).** Identity gating lives in exactly one tool handler and one Night path: `specialtyMarketToolEntries#settle_specialty_contract` calls `specialtyIdentityGates` (`markets-specialty.ts:1142-1159`) and refuses with `IDENTITY_GATES_FAILED` (`:1213-1226`); Night `limitOrderFillHandling` re-checks the same gates (`market-system.ts:1583-1610`). A tool-directory grep for `specialtyIdentity|IDENTITY_GATES_FAILED|identityGates` under `src/farmbench/tools/` matches only `markets-specialty.ts`, `registry-work-order-planting.ts` and `registry/inputs.ts`. `sell_spot` (`markets-tool-sell-spot.ts:128-...`) checks bushel-only units, standing, lien, caller-price rejection, grade/hold and haul reservation but **never** checks `lot.specialtyIdentity`; `settle_elevator` (`registry/logistics.ts`) uses `assertLotSaleable` (`elevator.ts:446-504`, moisture/unit only); `sell_direct` likewise has no identity check. `settledLotPriceCents`/`lotQualityPricingInputs` (`market-sale-paths.ts`) contain no `specialtyIdentity` reference.

**Impact.** A lot carrying a signed IP/malting programme whose isolation, cleanout, off-type, refuge or audit gate failed can be routed through `sell_spot`/`settle_elevator`/`sell_direct` without ever calling `specialtyIdentityGates`. `sell_spot` pays the full persisted grade price, dodging the contract's failed-lot discount (`failedLotPriceCents`, 40 c/bu). More seriously, `settle_elevator` has its own malting branch (`logistics.ts:1825-1864`) that computes `maltingRevenue = maltingBarleySettlementCents({ contractPrice: price + MALTING_PREMIUM_CENTS_PER_BU(150), ... })`, from the persisted harvest report and grade alone — so an identity-failed but `grade === 'malting'` lot can collect the 150 c/bu malting premium through the elevator even though `settle_specialty_contract` would refuse with `IDENTITY_GATES_FAILED`. That is a major compliance gap and an economically exploitable premium bypass. It contradicts the design intent in `lat.md/marketing-channels.md:17-23` ("Acceptance is an AND gate ... no outlet bypasses identity") and `lat.md/compliance-trade.md:29` ("Crop, livestock and specialty sale paths all resolve through the same ... gate, so a suspended claim cannot be paid by switching market channel").

**Exact fix.**
1. In `src/farmbench/engine/market-sale-paths.ts` add and export `lotIdentitySaleBlock(state: FarmState, lot: InventoryLotState, catalog?): { code: 'IDENTITY_GATES_FAILED'; reason; failed: string[]; enablingTool: 'sample_lot' } | null` that, when `lot.specialtyIdentity?.programmeId` is a known programme, calls `specialtyIdentityGates(programmeId, identity)` and returns the block with `specialtyIdentityFailures(gates)` when `!gates.allMet`. Mirror the exact code/enabling tool used at `markets-specialty.ts:1213-1226` and `market-system.ts:1600-1608`.
2. Call it in `src/farmbench/tools/registry/markets-tool-sell-spot.ts#sellSpotToolEntries.invoke` immediately after the `bushelOnlyLotBlock` check (`:149-153`) and before quote/price/Lien work; return the block as the tool result.
3. Call it in `src/farmbench/tools/registry/logistics.ts#settleElevator` beside `assertLotSaleable` **and before the malting branch at `:1825-1864`**, and in the `sell_direct` handler in `src/farmbench/tools/registry/market-channels.ts`. Gate the malting premium on `lotIdentitySaleBlock(...) === null` as well as on `grade === 'malting'`.
4. Replace the inline gate block in `src/farmbench/engine/market-system.ts#limitOrderFillHandling` (`:1583-1610`) with the same helper so all outlets share one authority; keep `settledLotPriceCents` unchanged (it should continue to price from persisted lot truth only).
5. Register `IDENTITY_GATES_FAILED` for each outlet's result codes (already in `tools/tool-codes.ts:287,772`).

**Regression scenarios.**
- Positive: sign `malting_barley`, deliver all documents, plant approved SKU, record isolation ≥ 50 m, clean equipment/bin, sample inside off-type tolerance with in-spec protein; `settle_specialty_contract`, `sell_spot`, `settle_elevator`, `sell_direct` and a Night limit fill each settle at the premium/feed outcome with all gates `allMet`.
- Negative: same lot with a failed cleanout or off-type gate but `grade === 'malting'`; every one of the five outlets returns `IDENTITY_GATES_FAILED` with the specific failed gate list, `settlementCents: 0`, and no inventory/cash mutation; in particular `settle_elevator` does **not** enter its malting branch and pays no 150 c/bu premium; `sample_lot` is named as the enabling tool.

---

## F25-01 — Medium — `specialtyContractDeadlines` dead helper (core deadline gap resolved)

**Finding (source-verified; historical lead from prompt).** `specialtyContractDeadlines` (`src/farmbench/tools/registry/markets-specialty.ts:98-122`) constructs `SpecialtyDeadline` rows with `id: specialty:delivery:<id>`, `kind: 'specialty_delivery'` and `enablingTool: 'settle_specialty_contract'`, but a repository-wide caller search finds only its definition. The **core** deadline gap is resolved: `namedDeadlines` (`src/farmbench/engine/observe-alerts.ts:655-672`) now scans `signedSpecialtyContractsFor(state).contracts` directly and emits the same id/kind/enabling tool, validated through `validateRegisteredToolReference` (`:612-624`). The duplicate implementation is dead code and risks future divergence (e.g., the helper hard-codes `amountCents: null` while `namedDeadlines` can carry amounts).

**Exact fix.** Either (a) delete `SpecialtyDeadline`, `specialtyContractDeadlines`, and `signedContractsFor` if no other consumer remains, updating `lat.md/marketing-channels.md:21` to cite `namedDeadlines`; or (b) make `namedDeadlines` call `specialtyContractDeadlines(state)` in place of its inline loop (`:655-672`) and delete the inline duplicate, so the published deadline has one authority.

**Regression scenarios.**
- Positive: sign a specialty contract with `deliveryDay = 240`; `namedDeadlines(state, 0, 200)` includes one `specialty:delivery:<id>` row with `daysUntil = 40` and `enablingTool: 'settle_specialty_contract'`.
- Negative: settle the contract's lot so `settledLotIds` is non-empty; the deadline disappears from the wall, and `get_observation` no longer advises settling that contract; no duplicate `specialty:delivery:<id>` row is emitted on repeated reads.

---

## F25-03 — Medium — Specialty delivery rows have no quantity, so Night delivery misses never fire

**Finding (source-verified).** `sign_specialty_contract` appends a `kind: 'delivery'` scheduled row (`SPEC-DELIVERY-<contract.id>`) with `dueDay`, `dueYearIndex`, `amountCents: null`, `productId: programmeId` — but **no `quantity`** (`markets-specialty.ts:514-532`). `applyDeliveryWindowMisses` filters `item.kind === 'delivery' && (item.quantity ?? 0) > 1e-9` (`market-system.ts:1027-1037`), so the specialty row is always skipped. Consequence: missing a specialty delivery window produces no `NOTICE-DELIVERY-MISSED`, no `DELIVERY_WINDOW_MISSED` standing debit, no 8 c/bu miss penalty, and no contract cancellation — even though programme traps promise "the contract can be cancelled" (`specialty-contracts.ts:689-690,715-716`). The deadline wall keeps publishing a stale past-due `specialty:delivery:<id>` because `namedDeadlines` filters only on `status`/`settledLotIds`/date presence (`observe-alerts.ts:655-663`), never on due date.

**Exact fix.**
1. In `markets-specialty.ts#sign_specialty_contract`, stamp `quantity: committedQuantity > 0 ? committedQuantity : 1` on the `SPEC-DELIVERY-*` scheduled item (aligning with `committedQuantity` from `quantity` arg), so the row passes the miss gate.
2. Add a Night sweep in `src/farmbench/engine/market-system.ts#createMarketSystem` (or a dedicated helper called from the Night pass) over `signedSpecialtyContractsFor(state).contracts`: for `status === 'signed' && settledLotIds.length === 0` and a due day strictly before the clock, post a specific `SPECIALTY_DELIVERY_MISSED` notice with `enablingTool: 'settle_specialty_contract'`, apply `specialtyShortfallCents(programmeId, committedQuantity ?? 0)` through `postMarketRealizedLoss`, and set the contract `status: 'cancelled'` once via a stable id key (reuse the once-key guards in `ledger.ts#postOnceKeyedLedgerEntry`).
3. Have `namedDeadlines` skip past-due specialty rows or label them `overdue` so a stale obligation is not advertised as a live enabling action.
4. Add the new result/notice codes through `tools/tool-codes.ts#requireToolResultCode`.

**Regression scenarios.**
- Positive: sign with `committedQuantity: 100`, `deliveryDay = 240`; settle 100 bu on/before day 240; no miss notice/penalty, `contract.settledLotIds` contains the lot, deadline gone.
- Negative: sign the same contract and advance past day 240 with `settledLotIds: []`; Night emits exactly one `SPECIALTY_DELIVERY_MISSED` notice, posts the shortfall charge once, marks the contract `cancelled`, and re-running Night on the same clock posts nothing more.

---

## F25-04 — Medium — Refuge compliance rests on a seed-order attestation with no planted-refuge seam

**Finding (source-verified; documented product decision).** `refugeOrderGate` (`input-market.ts:1253-1333`) uses `persistedRefugeAcres(state, productId)` when present, otherwise the caller's `refugeAcres`/`refugeTotalAcres` attestation (`:1271-1283`, tagged `persistedViaAttestation: true`). Those attested values are persisted on the seed lot's `specialtyIdentity` (`:867-877`) and delivered to inventory (`:1109-1112`). At settlement `deriveIdentityRecord` reads refuge from `chain.seedLot?.specialtyIdentity` (`markets-specialty.ts:303,345-354`), and `specialtyIdentityGates` evaluates `refugeComplianceMet(refugeAcres, refugeTotalAcres)` (`:1241-1249`). No plant-order or field record of *actually planted* refuge acres exists (grep `refugeAcres` in `src/farmbench` shows only the seed/lot seam; CHANGELOG v6 wave explicitly records "planted-refuge acres still have no persisted seam"). So an agent can attest 20% refuge at seed order, never plant it, and still pass the `refuge` gate. This is hidden state / a compliance gap for refuge-requiring programmes (it does not affect malting barley, whose programme documents omit `refuge_record` and whose `refuge` gate is waived absent a refuge stamp).

**Exact fix.**
1. Add `refugeAcres`/`refugeTotalAcres` (aliases `refuge_acres`, `refuge_total_acres`) to `plant_field`/zoned planting in `src/farmbench/tools/registry-work-order-planting.ts#createPlantingWorkOrder`, validated `0 <= refugeAcres <= field.acres` and stored in `WorkOrderEffectData`.
2. At plant completion (`src/farmbench/engine/crop-completion.ts#applyPlantCompletion`), stamp the persisted refuge acres/total onto `field.specialtyIdentity` as the authoritative planted-refuge record.
3. In `deriveIdentityRecord` (`markets-specialty.ts:303,345-354`), source `refugeAcres`/`refugeTotalAcres` from the field's planted-refuge record first; treat the seed-lot attestation as an advisory `order-side` value only and echo it in `ignoredArgs` when a planted record exists.
4. Keep `refugeOrderGate` as the order-side pre-check, but in `placeInputOrder` set `stewardshipAuditPassed`/refuge identity without promoting attestation to a settlement authority; update `lat.md/marketing-channels.md:117-125` and the CHANGELOG product note accordingly.

**Regression scenarios.**
- Positive: order trait seed with 20% refuge attestation, plant `refugeAcres = 20` on a 100-acre field, sample, settle; `identityGates.refuge === true` and the premium posts.
- Negative: attest 20% at order but plant 0 refuge (or omit `refugeAcres` at planting); `sample_lot`/settlement report `identityGates.refuge === false` with `failed: ['refuge']`, the premium is refused, and the seed-lot attestation appears only under `ignoredArgs`.

---

## F25-05 — Medium — Cleanout evidence reads the sprayer-hygiene seam and ignores trailer-bed cleanout

**Finding (source-verified).** Programme text requires "planter, combine, truck and bin cleanout" (`specialty-contracts.ts:683-687,733`). `deriveIdentityRecord` counts a machine as cleaned only when `hygiene.machines[]` has `lastCleanoutYearIndex === current year && lastCleanoutDay !== undefined` (`markets-specialty.ts:278-285`), where that stamp comes from `manage_sprayer clean` / `cleanSprayer` (`sprayer-hygiene.ts:585,667`). `registerSprayer` (`sprayer-hygiene.ts:192-226`) accepts any owned delivered machine, so an agent must "register" a planter/combine/truck as a sprayer to log grain cleanout — material agent friction and a misleading contract/UX mapping. Meanwhile `recordTrailerBedCleanout`/`hasHaulReceipt` (`crop-haul.ts:231-278,521-523`) is a real paid machine cleanout seam that is **not** consulted by `deriveIdentityRecord`; bin prep is counted only via `structure.lastBinPrepYearIndex` (`:286-294`). `cleanoutHoursLogged` can therefore be 0/0 ⇒ `no_evidence` even when the truck bed was cleaned through the haul path.

**Exact fix.**
1. In `src/farmbench/tools/registry/sprayer-hygiene.ts#sprayerHygieneToolEntries`, add a generic `cleanout` action (or rename `clean` to accept a `kind: 'grain'|'chemical'`) that stamps a neutral `lastCleanoutDay`/`lastCleanoutYearIndex` on any registered machine without writing chemical residue; keep `clean` semantics for sprayers.
2. In `src/farmbench/tools/registry/markets-specialty.ts#deriveIdentityRecord`, union the cleaned-machine set with machines carrying `crop-haul.ts#hasHaulReceipt` true and with `crop-haul.ts#recordTrailerBedCleanout` stamps for the current year, and document the mapping in `SpecialtyIdentityRecord.cleanoutHoursLogged`.
3. Update the programme obligation text (`specialty-contracts.ts`) to name the tool/action that logs grain-equipment cleanout, and publish that next-step hint in `sample_lot`'s failed-gate result (`enablingTool` already `sample_lot`; add `cleanoutTool: 'manage_sprayer cleanout'`).
4. Keep `cleanoutEvidenceStatus` (no-evidence on 0/0) unchanged.

**Regression scenarios.**
- Positive: register and clean planter, combine and truck this year and prep the bin; `sample_lot` reports `cleanoutEvidence: 'met'`, `identityGates.cleanout === true`, and the IP premium posts.
- Negative: clean only a truck bed through the haul path with no sprayer-hygiene stamp; after the fix the derive step credits it (premium pays); before the fix it reports `no_evidence`/`short` with `enablingTool` pointing at the cleanout action. A 0/0 log always stays `no_evidence`.

---

## F25-06 — Low — `sample_lot` sample identity is re-derived at settlement

**Finding (source-verified).** `sample_lot` calls `deriveIdentityRecord` and persists a `sampleId = SAMPLE-<year>-<day>-<lot.id>` plus sampled year/day on the lot/field (`markets-specialty.ts:356-358`, writes at `:673-676`). At settlement, `settle_specialty_contract` calls `deriveIdentityRecord` again (`:1142-1145`) and overwrites those stamps with the current day's sample id rather than consuming the persisted sample from `sample_lot`. The gate values are still state-derived (seed chain, isolation, hygiene), so settlement truth is intact, but the agent's sampling action is cosmetic for the sample id/day and can mislead an audit trail about when the lot was actually sampled.

**Exact fix.** In `deriveIdentityRecord` (`markets-specialty.ts:254-360`), when `lot.specialtyIdentity?.sampleId` is present and `sampledYearIndex`/`sampledDay` are valid and not in the future, retain those fields (and the gate evidence they carried) instead of minting a fresh `SAMPLE-*` id; only mint a new id when no persisted sample exists. Keep the state-derived recomputation of the other gate values so a stale label cannot pay a premium. Update `lat.md/marketing-channels.md#Specialty contracts` to state that `sample_lot` is the sample-of-record.

**Regression scenarios.**
- Positive: `sample_lot` on day 200, settle on day 240; the settled lot retains `sampleId` from day 200 and the premium posts.
- Negative: caller supplies a `sampleId` argument with no real `sample_lot` call; it is ignored/echoed and a fresh engine-derived sample id is used (no caller-forged sample can pass a gate).

---

## Resolved since prior audit

- **F25-01 core deadline gap — resolved (source-verified).** `namedDeadlines` (`observe-alerts.ts:655-672`) scans `signedSpecialtyContractsFor(state).contracts` and emits `specialty:delivery:<id>` with `kind: 'specialty_delivery'` and `enablingTool: 'settle_specialty_contract'`, validated against the live registry. This replaces the prior-audit gap where signed specialty deliveries were absent from the deadline wall.
- **F25-01 narrowed residual — still open (source-verified).** `specialtyContractDeadlines` (`markets-specialty.ts:98-122`) still has no caller; re-rated Medium here (dead helper / future divergence risk), not a core-loop blocker.
- **New/relevant symbols from the prompt notes verified live:** `publishedTestWeightBandForCrop` (`crop-quality.ts:2669`) is called only at `crop-quality.ts:2713,2734` (lot/crop grade reads); harvest completion uses `grainTestWeightBand` (`crop-completion-harvest.ts:1383`), not that helper. `hasWarehouseReceipt` (`lender.ts:169`) has live callers at `lender.ts:190,243,730`. Neither changes the persona verdict. Changed files (`crop-quality.ts`, `crop-completion.ts`, `market-system.ts`, `markets-specialty.ts`) were re-derived from current source, not assumed from the prior report.
