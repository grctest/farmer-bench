# Stage: combustion

Design intent: `lat.md/crops.md#Forage enterprise` says wet baling above the catalog severe-moisture gate risks a combustion loss of at most 20% in one night; the prompt asks for a real one-night loss, not just a quality note.

## Evidence matrix

| Gate | Status | Evidence |
| --- | --- | --- |
| Exposed | Yes | baling above the safe band stamps `combustionRiskPct` (`src/farmbench/engine/forage.ts:1025-1038`). |
| Reachable | Yes | moisture between the safe-band ceiling and 22 is baled (severe gate refuses at 22, `:922-924`). |
| Executed | Yes | Night rolls `uniform(seed, 'forage.combustion', day, lot)` (`:734-743`). |
| Effective | Yes | a hit burns `share = min(0.2, 0.02 + risk/400)` of the lot and consumes inventory (`:747-761`). |
| Observable/recoverable | Yes | `FORAGE_COMBUSTION` notice names the lot and points to `manage_forage`/`sell_forage` (`:782-794`). |
| Settled/durable | Yes | balanced `losses` debit / `inventory` credit posting (`:762-781`). |
| Repeatable/economical | Partial | risk is stamped at baling and never decays or clears (F-L2). |

## Per-stage trace

- **Risk derivation:** `(moisture - safeCeiling) / (22 - safeCeiling) * 100`, clamped to 100 (`:1027-1038`); zero at or below the safe band.
- **Roll:** independent per lot per day on the `forage.combustion` stream (`:734-742`).
- **Loss:** bounded by `FORAGE_COMBUSTION_MAX_LOSS_SHARE = 0.2` (`:154`, `:747-750`); the value is posted at `lot.valueCentsPerKg` (`:762`).
- **Ledger/NAV:** the posting reduces the `inventory` account; the inventory lot quantity is also reduced, so NAV falls.
- **Sale gate:** `forageLotSaleBlockReason` refuses when `unsaleable` or moisture >= 22 or `haySiloHeatingRisk` (`:325-348`), but see F-L1.
- **Source symbol:** `src/farmbench/engine/forage.ts#advanceForageNight` combustion block; `#haySiloHeatingRisk`.
- **Evidence class:** source-verified.

## Notes

The combustion mechanic is live and correctly bounded: a wet bale can lose up to 20% in a night with a real ledger loss. It is not a mere quality note.
