# Stage 7 - Profit and repeatability

Persona reconciles fees, storage and haul costs, penalties, nutrient value and yield against terminal NAV. Fixed setup: seed `42`, `realism_v1`, "standard diversified farm", 365-day horizon. **No 365-day run was executed**, so the economic result is *not established by a run*; the channels below are source-verified.

## Cash and NAV channels

| Channel | Where it posts | Sign |
| --- | --- | --- |
| MMP initial filing | `professional_fees`/`cash` 25,000c (+25,000c permit fee at >= 1,000 AU) (`compliance.ts:209-216`) | cash out |
| MMP annual update | `professional_fees`/`cash` = 15c/AU x arrears, min 1,500, cap 50,000/year | cash out |
| MMP late penalty | `fines`/`cash`, 10% of fee, cap 45,000/year + reputation (`compliance.ts:657-707`) | cash out |
| Construction review penalty | `fines`/`cash` 25,000c once (`compliance.ts:720-758`) | cash out |
| Storage registration | `storage`/`cash` per kg capacity (`manure-storage.ts:366-376`) | cash out |
| Overflow fine | `fines`/`cash` 8,000-18,000c per episode (`manure-storage.ts:592-598`) | cash out |
| Haul proceeds | cash in, storage down (`haulManure`) | cash in |
| Compost | labour cash out; soil amendment value into soil | mixed |
| Nutrient value | soil nutrient increase (no ledger asset) | indirect |
| Yield | soil N/P/K and organic matter feed crop growth | indirect |
| NAV | no manure-specific NAV bucket; soil quality and cash move the run | indirect |

## Source arithmetic

- Annual fee: `clamp(15c * AU, 1,500, 50,000)`. At 500 AU it is 7,500c; at the 50,000c cap it needs 3,334 AU.
- Late penalty: 10% of the fee, so 750c at 500 AU, capped at 45,000c; the reputation hit (-2) is the larger cost.
- Overflow: a full pit fines 12,000c once per episode; generation continues from the herd pool, so the fine recurs only after the store drains below freeboard.
- Manure nutrient value (provisional 1.2c/kg) versus fertilizer price: the spread is the fertility return, unmeasured here.

## Repeatability

- Filings repeat yearly (`lastAnnualFeePaidYearIndex`), the plan is a single persisted record, and storage/compost/haul records are bounded.
- Guard paths: `PREREQUISITE`, `VALIDATION_ERROR`, `INSUFFICIENT_FUNDS`, `RECORD_CAP_EXCEEDED`, `ALREADY_CONTAINED`, `UNKNOWN_FIELD`, `UNKNOWN_ID`, `UNSUPPORTED`, `CAPACITY_EXCEEDED` all fail without partial mutation.
- A second storage-application-compost cycle works: the herd pool refills, storage fills, windrows cure, compost applies. A year boundary resets the haul cap and the overflow marks as the store drains.

## Ruleset split: `standard` vs `realism_v1`

The manure, MMP, filing, application, storage and compost paths read no ruleset flag in the files reviewed. The `realism_v1`-weighted differences this persona touches indirectly are machinery upkeep/debt, not manure compliance.

## Verdict

- **Technical support: Partially functional** (see README).
- **Economic result: Not established.** No fixed-seed 365-day run was executed; fees, fines and nutrient value are priced but the persona's season economics are unmeasured.
