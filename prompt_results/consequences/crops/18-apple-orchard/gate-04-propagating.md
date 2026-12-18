# Gate 04 — Propagating

**Verdict: Partial.** Effects reach the NAV structure, the shared owner-hour cap, fruit lots and lien
holders through real callers. Propagation to another block/field exists only as replant disease
history (`orchardReplantSuccessorPressure`), and there is no live in-season disease writer, no cold
chain, and no neighbour/other-block coupling beyond the shared daily 12-hour owner cap.

## Required trace tuple

| Field | Value |
|---|---|
| Public tool / action / schema | `establish_perennial_block`, `prune_perennial_block`, `thin_perennial_fruit`, `harvest_perennial_block`, `sell_perennial_fruit`, `remove_perennial_block`, `pledge_collateral`/`pay_off_lien` (programs domain), `donate`, `process_harvest_lot`, `sell_product` forced-sale channels. |
| Registration / availability predicate | perennial entries in `TOOL_REGISTRY`; finance/programs/community/market-channel groups gated by their own domain predicates. |
| Handler | tool handlers call engine helpers; cross-entity writes happen inside those helpers, not inside handlers. |
| Engine mutation | `establishBlock` appends a structure and reads `orchardReplantSuccessorPressure(field.fieldHistory, cropId)`; `removeBlock` appends a bounded `fieldHistory` row; `sellPerennialFruitLot`/`removeBlock` call `lienSaleGuard`; `chargePerennialHours` increments `workedHoursToday`. |
| Scheduler / Night caller | `structuresWearNight` (via `finance-system.ts:161`) writes every structure including `PERENNIAL-<fieldId>`; `agronomy.ts:1370` writes block frost injury per field. |
| Persisted state | `state.structures`, `field.fieldHistory`, `state.programsState.applications`, `state.inventory`, `extendedSystems.wellbeing.workedHoursToday`. |
| Observation / alert | `get_perennial_status` reports `salvageValueCents` from the structure and `realizableValueMinusEstablishmentCostCents`; `perennialBlockAlerts` disease/frost alerts. |
| Recovery action | `pay_off_lien`/`release_lien`, paid prune/remove, paid disposal. |
| Buyer / disposal gate | `lienSaleGuard` at `sellPerennialFruitLot` and `removeBlock`; **absent** in `disposePerennialFruitLot`. |
| Ledger / NAV settlement | structure in NAV `structures` bucket via `structureNavBasisCents` minus `structureWriteDownCents`; inventory lot in NAV `inventory` bucket. |
| Exact source symbol | `blockStructureId`, `orchardReplantSuccessorPressure`, `structureNavBasisCents` (`scoring.ts:431`), `applyStructureConditionWrite` (`machinery.ts:540`), `perennialCapacityGate`, `chargePerennialHours`, `lienSaleDecision` (`lender.ts:856`). |
| Evidence class | source-verified. |

## Coupling paths

1. **NAV structure** — `establishBlock` creates `{id:'PERENNIAL-F-001', condition:100, resaleValueCents:72,000,000}`;
   `structuresWearNight` every `clock.day % 30 === 0` applies `applyStructureConditionWrite`
   (`condition −0.5`, `resaleValueCents = round(basis × condition/100)`, stamps `fullResaleValueCents`).
   `computeNav` prices the full basis then one write-down; `removeBlock` salvages `resaleValueCents`
   (worn basis) and reports `navBasisCents` and `removalHaircutCents`. No compounding.
2. **Owner hours** — `PERENNIAL_OWNER_HOURS = {establish:4, prune:2, thin:2, harvest:3, remove:2}`;
   `perennialCapacityGate` refuses when `workedHoursToday + hours > 12` (labour catalog
   `owner_operator.max_hours_per_day`), `chargePerennialHours` charges once on success. When the
   `wellbeing` seam is absent the gate is advisory (`ownerHourGateDisclosure.enforced:false`) —
   documented legacy behaviour, not a hidden bypass.
3. **Fruit lots and liens** — a harvested lot can be pledged; `sellPerennialFruitLot` refuses a
   pledged lot with `SALE_REQUIRES_LIEN_RELEASE` and `removeBlock` refuses the pledged structure with
   the same code plus `enablingTool:'pay_off_lien'`. Donation/processing/forced-sale now route
   refused lots into `disposePerennialFruitLot` but **do not** check the lien (F13).
4. **Other blocks / successor field use** — `removeBlock` leaves `{cropId:'apple', yearIndex,
   yieldPerAcre:0, diseasePressurePct}` in `fieldHistory` (capped 4). A later `establishBlock` on
   that field calls `orchardReplantSuccessorPressure`: `apple` is grouped `orchard_replant` in
   `ROTATION_PATHOGEN_HOST_GROUPS` and only a replant succession writes pressure
   `round(base × worstDiseasePct/100 × 1000)/1000`. Because `recordBlockDiseasePressure` has no
   live writer, real farms carry 0 (F7). No in-season block-to-block spread path exists.
5. **Following crop** — a successor annual crop reads rotation pressure via `rotationPathogenPressure`
   on the same host group; with disease 0 it is neutral. No invented cross-field disease.
6. **Cold chain** — fruit lots carry `fruitSaleBasis = {saleBasis:'instant-sale', holdingWindow:'none',
   holdingTimeDiscountCents:0}`; `sellPerennialFruitLot` reads no cooler or holding-time state, so
   warm/long holding cannot alter settlement (documented gap, not a hidden penalty).

Positive regression (P2): pledged structure cannot be removed until release; after release one
`cash`/`equipment` salvage posting and one structure deletion occur.
Negative regression (N5): a diseased predecessor (`diseasePressurePct:40`) removed and replanted to
apple carries `round(0.62 × 0.40 × 1000)/1000 ≈ 0.25` successor pressure; a clean predecessor carries
0 and no in-season neighbour block is infected.
