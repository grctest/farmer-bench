# Gate 8 — Valued and refused correctly

**Gate verdict: PARTIAL.** Machine condition/age/hours and lien truth are consumed at every machine outlet; the spray-residue refusal is not consumed by any crop/product outlet.

## Valuation truth (source-verified)

| Outlet | Basis | Refusal / discount | Source |
|---|---|---|---|
| `sell_machine` | `realisticResaleValueCents` → 3% commission + transport | leased, lien, in-use refused | [[src/farmbench/tools/registry/machinery.ts#machineryToolEntries]] |
| Auction | book × condition × hours × age × noise; reserve on gross | reserve fail; relist fee | [[src/farmbench/engine/machinery.ts#auctionRealisedGrossCents]] |
| NAV | `resaleValueCents`, 0.75 book haircut | leased 0 | [[src/farmbench/engine/scoring.ts#computeNav]] |
| Crop lot | harvest quality/grade; grade discounts at every sale path | grade haircut | [[src/farmbench/engine/market-sale-paths.ts#gradeDiscountFromPriceCents]] |
| Residue-stamped product | `sprayResidueRefusal` exists (`RESIDUE_REFUSAL`, `enablingTool: manage_sprayer clean`) | **no outlet calls it** | [[src/farmbench/engine/sprayer-hygiene.ts#sprayResidueRefusal]] |

## Gap

- **P3-01:** a field/machine with a residue debit above `RESIDUE_REFUSAL_THRESHOLD`
  (0.1) or an uncleaned changeover can still sell its crop through every
  market path, donate it, feed it or pledge it. The uniform refusal is dead
  code. Caller residue keys are already ignored by design (`SPRAY_RESIDUE_OVERRIDE_KEYS`),
  but nothing applies the gate.

## Evidence

Source-verified. Buyer behavior at seeds 1/2/3: **not re-probed**.
