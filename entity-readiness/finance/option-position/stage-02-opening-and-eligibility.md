# Stage 2 — Opening and eligibility (option position)

Verdict: **partial** — `open_option` validates contract/side/quantity/strike and posts premium/margin once, but a schema-conformant provider cannot send `side` or `positionId`. Evidence: source-verified; runtime not re-probed.

## Evidence matrix

| Claim | Class | Source symbol | Result |
|---|---|---|---|
| Contract from catalog, `UNKNOWN_CONTRACT` otherwise | source-verified | `advanced-systems.ts:677-684` | pass |
| Side validated long/short | source-verified | `advanced-systems.ts:685-688` | pass |
| Strike bounds and positive quantity | source-verified | `options.ts#validateStrike:494`, `#requirePositiveQuantity:510` | pass |
| Cash check before posting | source-verified | `advanced-systems.ts:753-759` | pass |
| Premium/margin posted once, unique position id default | source-verified | `advanced-systems.ts:691-693,760-831` | pass |
| `side`/`positionId` in exported schema | source-verified | absent | **fail (F-01)** |

## Full trace

- **Public tool/action + schema:** `open_option` / `open`; phase `*`; generated schema missing side/positionId/volatilityPct/floorPriceCentsPerUnit.
- **Registration/availability:** one entry, order 120; no availability predicate.
- **Handler:** `advanced-systems.ts#open_option:675-844` — engine `marketPrice`, `openOptionPosition`, premium/margin ledger postings, `ignoredArgs` for price overrides.
- **Engine mutation:** `state.options.positions` append; `marketing`/`cash`/`margin` postings.
- **Scheduler/Night:** nightly `optionNightMark` (`market-system.ts:1448`) and expiry settlement (`financial-lifecycle.ts:77-142`).
- **Persisted state/invariants:** position id default uses count+1; `invariants-advanced-systems.ts` validates seam.
- **Observation/alert:** `INSUFFICIENT_FUNDS`, `VALIDATION_ERROR` specific and non-destructive.
- **Ledger/NAV:** premium debits marketing/credits cash (long) or reverse with margin (short).
- **Fix refs:** F-01.
