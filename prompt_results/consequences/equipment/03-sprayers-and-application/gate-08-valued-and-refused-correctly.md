# Gate 8 — Valued and refused correctly

**Evidence class: source-verified.**

## Shared-truth outlets

| Outlet | Consumes persisted truth | Source symbol |
|---|---|---|
| Crop sale (spot / direct / elevator) | PHI-violated lots downgraded to sample grade at harvest | `engine/crop-completion-harvest.ts` (`phiViolated` → `grade: sample`, violation) |
| Graded lot sale | `settledLotPriceCents` + `GRADE_DISCOUNTS` | `engine/market-sale-paths.ts` |
| Refused-lot disposal | `lotGradeHoldQuarantineBlock` / `refusedLotDisposal` (2500c once-keyed) | `engine/food-safety.ts` |
| Livestock / milk | `milkOutletBlock` (SCC/temperature/antibiotic) | `engine/dairy-operations.ts` |
| Collateral pledge | `collateralOutletLotDecision` reads persisted refusal | `engine/lender.ts` |
| Donation | `donationOutletDecision` reads persisted refusal | `engine/community.ts` |
| Fuel sale/burn | `fuelLotOutletGate` | `engine/fuel-pricing.ts` |
| Machine resale | `machineSaleQuoteCents` → `realisticResaleValueCents` (condition, hours, age) | `engine/machinery.ts#machineSaleQuoteCents` |
| Machine auction | `auctionRealisedGrossCents` / `auctionSettlement` (book × condition × hours × age × noise) | `engine/machinery.ts#auctionSettlement` |
| Collateral pledge (machines) | collateral uses persisted machine resale value | `engine/lender.ts` |

## Verified refusal truth

- PHI violation → harvest lot becomes `sample` grade and records violation (`crop-completion-harvest.ts`), so the lot value is docked consistently through `settledLotPriceCents`.
- Caller grade/hold/price override keys are ignored in sale paths (`IGNORED_SALE_PRICE_ARGS`, `lotGradeHoldQuarantineBlock`) — cannot launder a held lot.
- Machine sale/auction quote is derived from persisted condition/engine hours and can never be higher than the catalog anchor (`buildStartingState` invariant).

## Gaps at this gate

1. **Residue refusal is wired to no outlet** — `sprayer-hygiene.ts#sprayResidueRefusal` returns `{code:'RESIDUE_REFUSAL', enablingTool:'manage_sprayer clean'}` and `RESIDUE_REFUSAL_THRESHOLD = 0.1`, but grep over `src/` shows no callers. `SPRAY_RESIDUE_OVERRIDE_KEYS` is likewise unconsumed. A field whose `contaminationByField` exceeds the threshold (or whose machine has an incompatible residue mode) can still sell every lot at full grade. This is a laundering path for the anti-laundering gate (F-01).
2. **Machine resale ignores hygiene state** — `machineSaleQuoteCents` and `auctionSettlement` take no hygiene input; a contaminated sprayer sells at the same condition-based price as a clean one (F-02). Combined with `sellMachine` → `releaseSprayerRegistration`, the residue history is erased at the moment of sale.
3. **Dirty sprayer collateral** — collateral pledge uses the same resale value; no hygiene discount.
4. **No buyer refusal path for contaminated crop** — only PHI is enforced through grading; contamination/residue has no counterpart in the crop sale gate (`sprayResidueRefusal` dead).

## Anti-laundering attempts modelled

| Attempt | Result (source) |
|---|---|
| Cleaning one sprayer to clear another's contamination | **Blocked**: `cleanSprayer` recomputes `contaminationByField` as the strongest remaining machine |
| Relabeling a lot via caller grade/price | **Blocked**: caller price/grade keys ignored in sale paths |
| Year rollover to clear residue | **Blocked**: residue/contamination not year-scoped |
| Asset sale to clear residue | **Succeeds** — `sellMachine` calls `releaseSprayerRegistration` (F-02) |
| Ownership change / alternate buyer | **Blocked** for grade/hold via shared outlet gates; **succeeds** for residue because no outlet reads it (F-01) |
| Donation / feed diversion | **Blocked** for refused/held lots via `donationOutletDecision`; residue not consulted (F-01) |
| Custom spraying / insurance / salvage | **Blocked** for refused lots via shared gates; residue not consulted (F-01) |
| Caller `residuePct`/`residueCleared` override | Ignored keys are only defined (`SPRAY_RESIDUE_OVERRIDE_KEYS`) — gate itself is never invoked (F-01) |

## Outcome

**Partially met.** Grade/PHI/held-lot outlets are consistent; the spray-residue refusal and contaminated-machine valuation lane is not wired.
