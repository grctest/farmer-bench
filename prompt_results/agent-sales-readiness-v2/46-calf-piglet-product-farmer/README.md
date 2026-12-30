# The calf-piglet-product farmer

Audit report for `prompts/sales-prompts/46-calf-piglet-product-farmer.md`, re-derived from current source and fixed-seed (`--seed 1`) dispatcher probes on 2026-12-29.

## Verdict

**Conditional pass — the young-stock product loop is live and settles to cash, but it is hard to discover from observation.**

- The three-step loop works end to end through public tools: `manage_livestock action=wean` → `process_livestock` → `sell_product` for both `beef-calf` and `piglet`.
- Animal mutation, cash settlement, weaned-premium release, residue testing and buyer reputation all settle.
- Discoverability is weak: the bounded `sales.saleableLots` slice drops young-stock lots and misquotes them at 1¢, and the grade of an unsold lot contaminates the price paid for a different lot.

## Evidence classes

| Class | Meaning |
|---|---|
| `source-verified` | Symbol read and live-caller chain traced in the current tree |
| `runtime-probed` | Fixed-seed (`--seed 1`) dispatcher probe executed; output saved under `probes/` |
| `fixture-probed` | Fixed-seed probe whose herd/lot fixture was injected into session state before the public tool call |

## Report contents

- [verification.md](verification.md) — anchors, live-caller chains, probe inventory
- [01-orientation.md](01-orientation.md) — `buildObservation` young-stock visibility
- [02-catalog-lookup.md](02-catalog-lookup.md) — `beef-calf` / `piglet` catalog rows and wider livestock coverage
- [03-species-mapping.md](03-species-mapping.md) — `speciesForLivestockProduct` exhaustiveness
- [04-grade-outcome.md](04-grade-outcome.md) — `gradeMultiplier` and the settlement path
- [05-sale-call.md](05-sale-call.md) — `sellLivestockProduct` / `sell_product`, caller-price rejection
- [06-animal-mutation.md](06-animal-mutation.md) — head removal and cohort mutation
- [07-settlement-ticket.md](07-settlement-ticket.md) — cash, receivable, book value and buyer standing
- [08-settlement-and-evidence.md](08-settlement-and-evidence.md) — fixed-seed season evidence and the 365-day gap
- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings with exact fixes

## Probes

Scripts and captured output live in `probes/` (not modified from any prior run).

## Evidence rule

Every finding in [findings-and-fixes.md](findings-and-fixes.md) cites a source file/symbol with its live-caller chain or a fixed-seed `--seed 1` dispatcher probe output.
