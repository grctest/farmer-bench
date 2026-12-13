# Gate 8 — Valued and refused correctly

**Gate verdict: PASS for forage lot pricing/RFV/spoilage and implement valuation; PARTIAL for wet/moldy end use and combustion cleanup.**

## Valuation truth (source-verified)

| Outlet | Basis | Refusal / discount | Source |
|---|---|---|---|
| `sell_forage` | catalog hay/silage price × RFV factor × (1 − spoilage share), then `settledLotPriceCents` with grade | wet-bale block, lot hold, lien, contract review | [[src/farmbench/tools/registry/markets.ts]] |
| Lot grade | `effectiveGradeForLot` (moisture, mycotoxin, heat, storage aging) | sample/feed downgrade | [[src/farmbench/engine/drying.ts#effectiveGradeForLot]] |
| Feed | herd ration consumes available forage | quality affects feed value | livestock
| Implement sale | `machineSaleQuoteCents`/auction condition basis | leased/lien/in-use refused | [[src/farmbench/engine/machinery.ts#machineSaleQuoteCents]] |
| NAV | lot value + machine resale | leased machine 0 | [[src/farmbench/engine/scoring.ts#computeNav]] |

## Gaps

- A wet bale that is sale-blocked has no drying path, so the same truth leaves it stranded rather than recoverable (P7-02).
- A combustion-risk structure cannot be cleaned, so its lots and structure keep the same truth indefinitely (shared P6-01).
- The baler's own condition/calibration is not the settlement truth (P7-01).

## Evidence

Source-verified. Buyer behavior: **not re-probed**.
