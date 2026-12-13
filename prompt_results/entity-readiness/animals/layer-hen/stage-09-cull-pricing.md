# Stage 9 - When to sell or cull, and price by quality

**Entity:** `layer`. **Scenario:** 60 hens, seed `farmer-seed-11`, `realism_v1`, 365 days (chosen, not simulated). Source-verified.

**Stage verdict: Partially functional.** Age/condition/health do drive the spent-hen class and the 400-day threshold, but the catalog price floor overrides the months-late discount and inverts the prime/spent price order (L-F02).

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | PASS | `cull_livestock`, `manage_livestock action=sell`, `process_livestock`, `get_cull_quote` (state-derived quote).
| Reachable | PASS | Quote is read-only; cull/process require an owned herd and pass the sale gate. |
| Executed | PASS | `cullClassForHerd` and `livestockSaleGate` decide from persisted age/condition/health; `process_livestock` mints the spent-hen lot.
| Effective | PARTIAL | The 150c floor makes a 12-months-late hen worth the same as a fresh spent hen, and a prime hen (120c at BCS 3) is worth less than a spent hen.
| Observable | PASS | Quote publishes class, monthsLate, reason and price; sale data publishes the class.
| Settled / durable | PASS | Cash posts once through `recordSale`; book value is derecognized.
| Repeatable | PASS | Further culls work while head remains.

## Trace

| Step | Tool/action and schema | Registration / availability | Handler | Engine mutation | Night caller | Persisted state / invariants | Observation | Ledger / NAV | Exact symbol | Class |
|---|---|---|---|---|---|---|---|---|---|---|
| Classify | read via `get_cull_quote` | any layer herd | `cullClassForHerd` | spent at age >= 400 or condition <= 2 or health < 70; monthsLate = floor((age-400)/60) capped 12 | n/a | herd age/condition/health | quote reason | n/a | `livestock-cohorts.ts#cullClassForHerd` | source-verified |
| Quote | `get_cull_quote` | livestock owned | `cullQuoteForHerd` | base = weight x cents/kg x condition; curve x spent 0.25 x late; floor at catalog 150c | n/a | none | class, monthsLate, price | n/a | `registry-livestock.ts#cullQuoteForHerd` | source-verified |
| Process | `process_livestock {product: spent-hens}` | layer | `process_livestock` | removes head, mints lot at 150c/head | n/a | inventory lot, herd head | result | inventory debit; cash later | `tools/registry/animal-care.ts#process_livestock` | source-verified |
| Cull | `cull_livestock {herdId, headCount}` | livestock owned | economic cull handler | removes head, posts payout, records genetics | n/a | herd, genetics | class warning | cash/sales entry | `tools/registry/animal-care.ts` cull handler | source-verified |

## Findings in this stage

- **L-F02 (Medium)** - `cullQuoteForHerd` takes `Math.max(curve.priceCentsPerHead, catalogFloor)` for spent hens while a prime layer quote is `defaultCullPriceCentsPerHead` (2 kg x 75c/kg x 0.8 = 120c). The catalog floor (150c) therefore makes the months-late multiplier inert and prices spent above prime. Fix and regressions: [findings-and-fixes.md](findings-and-fixes.md#l-f02).

## Positive evidence

- No caller can override the grade or price: the quote is state-derived and `process_livestock` ignores `grade`, `weightKg`, `avgWeightKg` and `daysSinceBirth`.
- Spent-hen sale is the same lot that `sell_product` accepts, with the ordinary withdrawal/quarantine gates.

## Negative evidence / gaps

- Timing does not pay: because the floor dominates, culling at 400 d and at 520 d settle the same 150c/head while the later bird has eaten ~120 more days of feed. The "months-late cap" is a readout only.
