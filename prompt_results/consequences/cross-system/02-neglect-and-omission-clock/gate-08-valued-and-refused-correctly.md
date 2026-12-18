# Gate 8 - Valued and refused correctly

**Verdict: PASS.** Degraded live animals, livestock products and lots are consumed by the same state-derived gates at every outlet traced: the processor, auction, cull, direct and alternate milk channels, donation, neighbour sale, insurance and collateral. No parallel advisory table was found, and caller-supplied grade/health/price labels are echoed and discarded rather than priced.

Run identity: seed 1, `standard`, `full`, `herd`, `baseline`, `standard`, pragmatist, 365 days. No runtime probe.

## Outlet parity

| Asset | Refusal / valuation authority | Outlets that call it | Caller override handling | Exact symbol | Evidence |
|---|---|---|---|---|---|
| Live animals and livestock products | `livestockSaleGate` (standstill, control zone, quarantine, withdrawal, clinical sickness, traceability, deadstock, certificate, immature batch) | `markets.ts` (send_to_processing), `animal-care.ts` (cull), `registry-livestock.ts` (sell), `registry-livestock-sales.ts` (product sale / buy), `registry-livestock-depth.ts` (auction / processor queue) | `CALLER_ATTESTATION_ARG_KEYS` dropped by `callerAttestationIgnoredArgs`; movement clear flags listed in `IGNORED_MOVEMENT_CLEAR_FLAGS` | `livestock-sale-gate.ts#livestockSaleGate`, `#LIVESTOCK_SALE_GATE_CODES` | source-verified |
| Milk and manufactured dairy | `milkOutletBlock` -> shared lot gate for processor, donation, feed diversion, custom slaughter, insurance, salvage, collateral | `registry-livestock-sales.ts`; alternate outlet names in `MILK_ALTERNATE_OUTLETS` | `MILK_OUTLET_OVERRIDE_KEYS` (grade, premium, price, SCC, buyer, outlet) ignored | `dairy-operations.ts#milkOutletBlock`, `#MILK_ALTERNATE_OUTLETS` | source-verified |
| Crop and processed lots (human consumption) | `lotConsumptionBlock` / `sharedOutletLotBlock` (grade hold, quarantine, traceability, residue hold) | spot sale (`markets-tool-sell-spot.ts`), donation and neighbour sale (`community.ts`), insurance (`insurance.ts`), water-rights collateral (`water-rights.ts`), specialty and channel handlers (imported gate symbols) | attestation keys ignored; lot grade read from persisted state | `food-safety.ts#lotConsumptionBlock`, `#sharedOutletLotBlock` | source-verified |
| Eggs | egg-lot contamination share | shared consumption gate; `disposeContaminatedEggs` is the only cure | caller grade cannot clear | `food-safety.ts#eggLotContaminationShare` | source-verified |
| Fish | pond grade stamped at harvest | `fishLotConsumptionBlock` | later pond health cannot retroactively upgrade or downgrade a harvested lot | `animal-enterprises.ts#fishLotConsumptionBlock` | source-verified |
| Machines | engine resale quote from condition | `repair_machine`, auctions, `sell_machine` | caller price echoed as ignored | `machinery.ts#withRecomputedResale`, `#auctionSettlement` | source-verified |
| Structures | condition-scaled resale | `sell_structure` | price/transport keys ignored | `structures.ts#structureSaleGrossCents` | source-verified |

## Anti-laundering checks
- A dead animal cannot be sold: deadstock movements plus the sale gate return `DEADSTOCK_NOT_SALEABLE`; the cull path forwards the same code.
- A sick or withdrawn herd cannot be sold, donated or processed: `clinicalSick` is a hard refusal read only from the persisted flag, and the processor path calls the same gate.
- A warm-tank or high-SCC milk load cannot pick a softer outlet: all alternate outlets map onto the shared lot gate, and a refused load pays zero with a posted disposal cost.
- Donation and neighbour sale are not softer than spot: they call the same lot gate with traceability relaxed only where the crop path already uses the farm-level chain audit.
- Caller-supplied grade, moisture, health and price attestations are never authoritative; closed schemas reject unknown keys and permissive tools echo them in `ignoredArgs`.
