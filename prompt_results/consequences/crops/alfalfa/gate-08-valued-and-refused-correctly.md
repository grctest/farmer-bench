# Gate 8 — Valued and refused correctly

**Verdict: Partially functional.**

Every forage sale consumes the persisted lot grade and moisture through the one
grade table (`GRADE_DISCOUNTS`), and a ≥22% bale refuses at bale time and at
sale. A sample lot earns 15% less everywhere it can be sold. But the named
forage buyers (`processor`, `feed_mill`, `coop_contract`) do not exist for hay,
the contract fallback does not apply to hay (`cropId` is `'hay'`), and one
secondary outlet (donation) is missing the unsafe-forage gate.

## Trace tuple

| Slot | Evidence |
|---|---|
| Public tool / action and schema | `sell_forage` (`registry/markets.ts`; args `product`, `quantityKg`, `lotId`) |
| Registration / availability predicate | order 51.9, phase `M/A/E`, no state predicate |
| Handler | `sell_forage` invoke → `forageLotSaleBlockReason` → `lotSettlementGuard` → `effectiveGradeForLot` → `settledLotPriceCents` → `sellSpotLot` |
| Engine mutation | `sellSpotLot` reduces inventory, credits `crop_sales`/`cash` |
| Scheduler / Night caller | n/a (direct sale); Night storage pass can downgrade the lot via `advanceStoredCropQuality` |
| Persisted state | `inventory[].grade`, `storageQuality.moisturePct`, `extendedSystems.forage.lots[].unsaleable` |
| Observation / alert | `forageLots` moisture/quality; `forage:combustion`, `UNSAFE_FORAGE_REFUSED` |
| Recovery action | `sell_forage`, `manage_forage`, disposal duty |
| Buyer / disposal gate | `forageLotSaleBlockReason` → `WET_BALING_COMBUSTION_RISK`; `lotSettlementGuard`; `chargeUnsafeForageDisposalOnce` |
| Ledger / NAV settlement | `sellSpotLot` posts `crop_sales`/`cash`; refused lot pays zero and posts a disposal cost |
| Exact source symbol | `GRADE_DISCOUNTS` (`engine/grade-discounts.ts:15`), `settledLotPriceCents` (`engine/market-sale-paths.ts:645`), `buildSettlementTicket` (`engine/elevator.ts:884`), `forageLotSaleBlockReason` (`engine/forage.ts:320`), `effectiveGradeForLot` (`engine/drying.ts:1474`) |
| Evidence class | source-verified |

## Grade and price truth (source-verified)

- `GRADE_DISCOUNTS`: `US No. 1` 0%, `US No. 2` 2%, `sample` 15%; unknown grade
  falls back to `DEFAULT_GRADE_DISCOUNT = 0.05`.
- `alfalfaForageQuality` emits only `US No. 1`, `US No. 2` or `sample`.
- `sell_forage` computes `marketPriceCentsPerUnit` from the catalog `hay` price
  × RFV factor (clamped 0.6–1.2) × (1 − spoilage share) and passes
  `effectiveGradeForLot(lot)` into `settledLotPriceCents`. Caller `grade`/price
  keys are echoed in `ignoredArgs`.
- `settledLotPriceCents` returns `min(lot settled value, grade-adjusted market
  quote)` for ordinary lots (a state-derived factor above 1 is the only
  exception); a caller cannot raise either side.
- `buildSettlementTicket` is the elevator settlement helper; the hay sale does
  not use it (the hay sale posts directly through `sellSpotLot`), which is the
  main reason the alfalfa contract gate does not apply.

## Refusal paths

| Condition | Where refused | Code |
|---|---|---|
| moisture ≥ 22 at baling | `baleForage` | `WET_BALING_COMBUSTION_RISK` |
| moisture ≥ 22 at sale | `forageLotSaleBlockReason` | `WET_BALING_COMBUSTION_RISK` |
| `unsaleable` (heating & quality < 60) | `forageLotSaleBlockReason` | `WET_BALING_COMBUSTION_RISK` |
| lien / graded hold / quarantine | `lotSettlementGuard` | shared codes |
| contract review outstanding | `contractReviewBlock` | `CONTRACT_REVIEW_REQUIRED` |

## Anti-laundering assessment

- **Relabelling**: the lot's persisted `grade` is read by `effectiveGradeForLot`;
  a caller `grade` on `sell_forage` is echoed as ignored. No upgrade.
- **Lot split**: quantity is bounded by the lot's inventory quantity; splitting
  does not reset grade/moisture.
- **Another buyer**: `sell_spot`/`settle_elevator` are bushel-only (hay is `kg`,
  rejected as `UNIT_MISMATCH`/`NON_BUSHEL_LOT`), and the direct channels do not
  list `hay`. The only hay outlet is `sell_forage`.
- **Donation / feed diversion**: `donate` checks `lotConsumptionBlock` and
  `lotSettlementGuard` but **not** `isUnsafeForageLot`/`forageLotSaleBlockReason`.
  A wet/unsaleable hay lot is therefore not refused by the donation path, so a
  damaged bale can be given away instead of paying the disposal duty. No value
  is minted, so this is a Medium gap (F-21).
- **Insurance / forced sale**: `sell_forage` is the only outlet and applies the
  same refusal; forced-liquidation NAV marks the hay at its book value.
- **Year rollover**: no reset of `grade`, `moisturePct`, `unsaleable` or
  `depleted`.

## Gaps

- No hay buyer channels (`processor`, `feed_mill`, `coop_contract`); only the
  spot `sell_forage` exists (F-10).
- `sell_forage` passes `cropId: lot.productId` (`'hay'`), so the alfalfa contract
  fallback (`CONTRACT_FALLBACK_FACTOR = 0.8`) and `premium_alfalfa` never apply
  to hay (F-10).
- The donation outlet does not consume the unsafe-forage refusal (F-21).
