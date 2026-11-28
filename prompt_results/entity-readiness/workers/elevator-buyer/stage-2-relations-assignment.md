# Stage 2 — Best and worst relations and sale assignment

**Verdict: Partially functional.** Evidence: source-verified; runtime not re-probed.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| Buyer standing priced into every outlet | `src/farmbench/engine/buyer-standing.ts:81-126` | source-verified |
| Price/terms multipliers from score | `src/farmbench/engine/reputation.ts:106-114` | source-verified |
| `recordBuyerSale` on settlement | `src/farmbench/engine/buyer-standing.ts:139-145`; `advanced-systems.ts:637-641` | source-verified |
| `neg-buyer-standard` profile | `src/farmbench/catalog/data/negotiation/profiles.json:20-32` | source-verified |
| Sale tools route to buyer profile | `src/farmbench/tools/registry/advanced-systems.ts:372-377` | source-verified |

## Complete trace

- Good conduct (conforming delivery) raises buyer score via `recordBuyerSale`; low standing lowers price/terms via `reputationPriceMultiplier`; blacklist suspends (`buyerStandingBlock`).
- `open_negotiation` with buyer profile always addresses `elevator-staff`, whose standing folds into `elevator` — a poor relationship does worsen negotiation terms.
- Wet/docked grain reduces settled amount through ticket math rather than standing alone.
- Evidence: source-verified; no dispatcher probe.

## §3 specific checks

- Standing changes price/terms — yes. Poor relationship produces worse terms/refusal — yes (blacklist). Profile selected — yes.

## Findings raised here

- EL-01 (Medium) (staff identity), EL-03 (Low) (admission hours).
