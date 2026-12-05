# Stage 1 — Orientation

All claims **source-verified**; runtime not re-probed.

## Evidence matrix

| Gate | Public tool / schema | Registration & availability | Handler → engine | Observation | Ledger/NAV/invariant | Evidence | Verdict |
|---|---|---|---|---|---|---|---|
| Exposed | `get_input_market`, `get_field_status`, `get_profit_levers`, `get_observation` | Reads phase `*`; registry uniqueness (`registry.ts:641-650`) | Input quotes from input-market catalog/prices | Field status publishes stand stage/hot-days/flowerCutting (`observability.ts:660-668`) | — | source-verified | Pass |
| Reachable (cheap seed discovery) | Seed products: cut_flowers 8¢/seed, sunflower_flowers 12¢/seed (`seed.json:246-276`) | — | **Per-seed price reverses per-acre ranking**: 45,000 seeds/ac ⇒ 360,000¢/ac (cut) vs 18,000 ⇒ 216,000¢/ac (sunflower) — source arithmetic from catalog rates | No per-acre-cost field found in traced quote path | — | source-verified | Partial (M93-05) |
| Effective | No-input options discoverable? Tending tools exist (stage 3); nothing marks "skip is viable" | — | Quality model prices withholding via pest/nutrient factors (stage 3) | Flower enterprise budget view (labour-excluding, stage 8) | — | source-verified | Partial |
| Observable | Next enabling tool hints on refusals | — | Cooler hints wrong (92-F92-01 applies equally here) | No pre-plant cooler alert when absent | — | source-verified | Partial |

## Trace

An agent can discover crop ids, bunch units, windows, seed lots, and field state before buying. What it cannot discover from the read surface: (a) true per-acre seed cost ranking, (b) that a 400,000¢ cooler is a hard prerequisite to mint/sell any lot (stage 06). Both are learnable only by spending or by queue refusal.

Findings: M93-05, M93-01.
