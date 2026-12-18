# Path 2 - Combustion risk

Claim under test: an over-moisture bale must risk a one-night combustion loss,
not just a quality note (`lat.md/crop-operations.md#Hauling and storage`).

## Source evidence (source-verified)

- `src/farmbench/engine/forage.ts#baleForage` (1000-1239) refuses
  `windrow.moisturePct >= WET_BALING_SEVERE_MOISTURE_PCT` with
  `WET_BALING_COMBUSTION_RISK` (1015-1017), and for a wet-but-not-severe bale
  stamps
  `combustionRiskPct = round((moisture - safeCeiling) / (severe - safeCeiling) * 100)`,
  capped at 100 (1120-1131).
- `advanceForageNight` draws `uniform(seed, 'forage.combustion', day, lot:<id>, 1)`;
  on a hit it burns
  `min(FORAGE_COMBUSTION_MAX_LOSS_SHARE, 0.02 + risk/400)` of the lot
  (`FORAGE_COMBUSTION_MAX_LOSS_SHARE` = 0.2, `forage.ts:147`), consumes the kg
  from inventory, posts a balanced `losses`/`inventory` entry at the provenance
  lot value, and emits one `FORAGE_COMBUSTION` notice (827-890).
- The sale gate `forageLotSaleBlockReason` refuses a lot at/above the severe
  band or when `haySiloHeatingRisk` fires in warm holding (319-342), so a wet
  bale is also unsaleable.

## Observed state changes

On a fire: inventory kg down, a ledger loss entry, a notice, and the provenance
lot quantity reduced. `combustionRiskPct` persists for the life of the lot.

## Rejection codes

`WET_BALING_COMBUSTION_RISK` at baling/sale; the Night fire is a loss, not a
code.

## Score effect

Inventory NAV and the `losses` account fall by the burned value (cash-neutral).

## Findings

F6: the risk percentage is stamped once and never decays; a bale that dries in
storage keeps its nightly fire odds all year.

## Verdict

PASS (source-verified): a real seeded one-night loss with a hard 20% share cap.
