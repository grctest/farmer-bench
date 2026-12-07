# Stage: combustion

Design intent: an over-moisture bale must risk a one-night combustion loss, not just a quality note.

## Evidence matrix

| Gate | Status | Evidence |
| --- | --- | --- |
| Exposed | Yes | `combustionRiskPct` on the forage lot (`src/farmbench/engine/forage.ts:1090`). |
| Reachable | Yes | set when moisture exceeds the crop safe-band ceiling (`:1027-1038`). |
| Executed | Yes | nightly roll on the `forage.combustion` stream (`:734-796`). |
| Effective | Yes | burns a share of the lot and posts a balanced loss (`:743-781`). |
| Observable/recoverable | Yes | `FORAGE_COMBUSTION` notice with `manage_forage`/`sell_forage`. |
| Settled/durable | Yes | inventory and ledger updated together. |
| Repeatable/economical | Yes | per-night. |

## Per-stage trace

- **Tool/schema:** baling at or above severe moisture is refused (`:922-924`), so risk is bounded below 100%.
- **Engine mutation:** `fireRoll < combustionRiskPct/100`; `share = min(FORAGE_COMBUSTION_MAX_LOSS_SHARE, 0.02 + risk/400)` (`:743-750`).
- **Scheduler/Night caller:** `advanceForageNight`.
- **Persisted state/invariants:** burned kg removed from inventory; lot quantity reduced (`:759-761`).
- **Observation/alert:** notice carries the action.
- **Ledger/NAV:** `losses` debit / `inventory` credit (`:762-781`), so NAV and ledger agree for this loss.
- **Source symbol:** `src/farmbench/engine/forage.ts#advanceForageNight`.
- **Evidence class:** source-verified.

## Notes

This stage is fully functional: risk is state-derived from persisted moisture and the loss is posted.
