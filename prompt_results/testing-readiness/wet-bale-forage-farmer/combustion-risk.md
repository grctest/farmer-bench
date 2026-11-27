# Combustion risk

**Verdict: GUARDED, with a strict refusal at severe moisture.** The agent cannot bale above the catalog severe-moisture gate; wet-but-not-severe bales carry a one-night combustion draw capped at 20%.

## Design intent

[[lat.md/crops.md#Forage enterprise]]: "wet baling above the catalog severe-moisture gate risks a combustion loss of at most 20% in one night." The prompt expects "an over-moisture bale must risk a one-night combustion loss, not just a quality note."

## Source trace (source-verified)

- `src/farmbench/engine/forage.ts:124-130` `FORAGE_COMBUSTION_MAX_LOSS_SHARE = 0.2`; `WET_BALING_SEVERE_MOISTURE_PCT` resolves the catalog alfalfa `elevator_severe_moisture_pct` with fallback 22.
- `src/farmbench/engine/forage.ts:279-292` `WET_BALING_COMBUSTION_RISK` is the sale-block reason for a baled lot at or above the severe gate.
- `src/farmbench/engine/forage.ts:665-667` `baleForage` **refuses** a windrow at or above the severe gate with `code:'WET_BALING_COMBUSTION_RISK'` (registered in `tool-codes.ts`), state unchanged.
- `src/farmbench/engine/forage.ts:766-775` a windrow above the safe-moisture band but below severe receives a stamped `combustionRiskPct` on the lot, scaled by `(moisture − safeMax) / (severe − safeMax)`.
- `src/farmbench/engine/forage.ts:477-543` `advanceForageNight` draws `uniform(seed, 'forage.combustion', day, 'lot:<id>', 1)` on an isolated stream; a hit burns `min(0.2, 0.02 + riskPct/400)` of the lot, consumes inventory, posts a balanced `losses` debit / `inventory` credit, and emits a deduplicated `FORAGE_COMBUSTION` notice naming `manage_forage`/`sell_forage`.
- `src/farmbench/engine/forage.ts:212-213` `combustionRiskPct` is persisted on `ForageLotRecord`, so the risk survives replay.

## Observed state changes / rejection codes (source-derived)

- Severe wet bale attempt → `WET_BALING_COMBUSTION_RISK` tool rejection, no lot minted. This is a successful guard for the persona's "bale above safe moisture" variant.
- Wet-but-not-severe bale → lot minted with a persisted risk; a Night hit removes at most 20% in one night and posts a balanced ledger loss with a named notice. No hit leaves quantity unchanged but the stamp remains for later nights.
- Score effect: the loss debit enters P&L and the reduced inventory value enters NAV (`scoring.ts:540-543`); neither a pure quality note nor a hidden credit.

## Assessment

Combustion is a real one-night loss mechanism, not a note. The only caveat is that the persona's most extreme framing (bale above severe moisture) is refused outright; that is still a successful outcome under the prompt's "expected rejections are successful."
