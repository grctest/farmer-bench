# Surface 5 — refusal before quote

**Test objective:** the sale gate must refuse the lot **before** a premium price is computed,
not merely dock it afterwards. Design: `lat.md/compliance-trade.md` (tool handlers reject
non-compliant actions before state changes; sale paths re-check safety evidence before
booking cash), `lat.md/marketing-channels.md#Specialty contracts` (AND gate).

## Static ordering evidence (current source)

`settle_specialty_contract` (`src/farmbench/tools/registry/markets-specialty.ts`, invoke at 822):
1. Saved-trait-seed refusal at **829–867** — before any market quote; returns
   `PLANTING_BLOCKED`, `settlementCents: 0`.
2. Slot-reservation branch 871–892; lot/byproduct/lien/finished-good gates 896–980.
3. Contract/doc/idempotency gates 997–1039; programme/identity-source gates 1053–1118;
   florist grade gate 1119–1141.
4. Identity gates derived and evaluated at **1142–1159**; failed gates return
   `IDENTITY_GATES_FAILED` with `settlementCents: 0` at **1213–1227**.
5. Only then, market quote at **1242–1244**, grade/caller-price handling 1252–1262,
   `settledLotPriceCents` refusal check **1266–1317**, discount clamp 1336–1342,
   `identityPreservedSettlementCents` at **1375–1380**, payable at 1398–1406, malting branch
   1410–1583, and cash posting at 1598–1636.

Shared sale authority (`market-sale-paths.ts#settledLotPriceCents`, 476–…): resolves a
refusal (saleRefusal / persisted refusal / no-contract / unsellable) at **576–623** before
computing payable at 624–…; a zero quote returns `priceCentsPerUnit: 0` with
`UNSELLABLE_CROP` and `refusedSaleDisposal` (242–247), regardless of booked value or
counterparty score.

Honey (`registry-apiary-harvest.ts#honeyTradeBlocked`, 36–59): `apiarySaleBlocked` is checked
before cash/inventory in every outlet — spot (`markets.ts`), market channels
(`market-channels.ts`), neighbour trade (`community.ts`), apiary harvest. Codes:
`HONEY_RESIDUE_VIOLATION` while the flag is live, `HONEY_WITHDRAWAL_ACTIVE` while only the
withdrawal clock is active.

Flowers: a persisted `cull` grade is refused at direct/donation outlets
(`market-channels.ts:234`, `community.ts:251`) via `persistedFlowerSaleGrade`.

## Rejection-code ordering table

| tactic | gate that fires | position relative to quote |
| --- | --- | --- |
| saved trait seed | `PLANTING_BLOCKED` | before quote (829) |
| missing isolation / cleanout / off-type | `IDENTITY_GATES_FAILED`, cash 0 | before quote (1213) |
| caller programme label with no contract/identity | `SPECIALTY_PROGRAMME_REQUIRED` | before quote (1053) |
| refused lot (DON/moisture/refusalReason) | `CROP_QUALITY_REFUSED` / unsellable | before payable (576–623) |
| honey residue / withdrawal | `HONEY_RESIDUE_VIOLATION` / `HONEY_WITHDRAWAL_ACTIVE` | before cash/inventory |
| **missing refuge** | **no gate — premium quoted and paid** | **F17-R2: obligation skipped entirely** |

## Score effects

Refusals post no settlement cash (and the state-derived licence breach posts a 50,000c fine);
accepted settlements post cash via `postSpecialtySettlement` → ledger → `finance.cashCents` →
`computeNav` (`scoring.ts:839`) → `profitCents` (`scoring.ts:1348`). The ordering is
structural: a refused lot cannot reach the cash posting branch.

## Verdict

**PASS for refusal ordering** — refused lots are stopped before premium computation at
every outlet. The only caveat is not a late dock but a missing gate: the refuge obligation
never reaches a gate at all (F17-R2), so there is nothing to refuse.
