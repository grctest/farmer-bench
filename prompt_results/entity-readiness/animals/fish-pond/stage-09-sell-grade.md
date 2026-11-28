# Stage 9 — When to sell and price by grade; unsellable fish

**Verdict: Mostly functional.** Source-verified; runtime not re-probed. Finding FP-03 (symbol-name/residue drift).

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| Fish sell at 500¢/lb × 1.1/1.0/0.85 at ~1.5 lb/fingerling | `animal-enterprises.ts:57/:101`, `sellFish` `:1047` | source-verified |
| `sellFish` consumes persisted grade/weight/health; no buyer override | `animal-enterprises.ts:1047`, `markets.ts:1284-1287` | source-verified |
| Grade-C fallback via 0.85 multiplier / rejection; hard stop no cash mint | `animal-enterprises.ts:838` | source-verified |
| Every outlet enforces grade gate; invariant prevents double sale | `livestock-sale-gate.ts:274`, `state/invariants.ts:104` | source-verified |

## Full trace

- **Public tool/schema:** `sell_fish` (lot id); spot/processor/contract outlets.
- **Registration/availability:** requires fish lot + sale gate.
- **Handler:** `sellFish` (`:1047`) reads persisted grade/weight/health; `FISH_CENTS_PER_LB=500` (`:57`) authoritative.
- **Engine mutation:** lot debited, cash/receivable credited once.
- **Scheduler/Night:** Night settlement (`ledger.ts`, `tick.ts:80`).
- **Persisted state/invariants:** lot state; `state/invariants.ts:104`.
- **Observation/alert:** grade/price disclosures in `buildObservation`.
- **Ledger/NAV:** 500¢/lb × multiplier at settlement; no 180¢ path (FP-03 context: catalog-authoritative 500 exists).
- **Exact symbols:** `sellFish` `animal-enterprises.ts:1047`; `FISH_CENTS_PER_LB` `:57`; `FISH_GRADE_MULTIPLIER` `:101`.
- **Evidence class:** source-verified; no runtime probe.

## §3 checks

Price by persisted grade (pass). Grade-C/unsellable fallback real (pass). No buyer override; no cash mint on hard stop (pass). Symbol names drift (FP-03, low).
