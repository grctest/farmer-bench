# Stage 5 — Outcome

Does a fixed-seed year show a real feed, cash or loss delta, and are forged moisture labels rejected?

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Yes | feed budget, inventory, cash |
| Reachable | Yes | budget closure and sales |
| Executed | Not re-probed | no dispatcher probe authorized |
| Effective | Yes | emergency feed and losses post cash |
| Observable | Yes | `forageAlerts`, cover days |
| Settled | Yes | ledger entries |
| Repeatable | Yes | deterministic |

## Trace

- Feed budget closure: `applyForageBudgetClosure` (`src/farmbench/engine/forage.ts:599`) buys emergency feed when cover is short, posting a ledger entry and a once-keyed notice.
- Losses: spoilage consumes inventory; combustion posts a balanced `losses`/`inventory` entry (`:764`).
- Forged labels: moisture is always read from the windrow, and bale grade is capped by `baleMustinessGradeCap` from moisture and delay (`:1067`); no caller moisture field is read.
- Sale: `sell_forage` prices the lot from `valueCentsPerKg` and RFV.
- Source symbols: `src/farmbench/engine/forage.ts:599`, `:764`, `:1067`.
- Evidence class: source-verified for mechanism; not re-probed for the year delta.

## Result

The stream settles real feed, cash and loss. Forged moisture labels are rejected by construction because no input path carries moisture. What is missing for a clean economic verdict is a curing counterfactual: the only forage lens is a sale-price proxy (`58-forage-seed-byproduct-farmer`, `src/farmbench/runner/lifecycle-drivers-environmental.ts:1512`), not a cut-timing/curing comparison (Medium, FB56-M1).
