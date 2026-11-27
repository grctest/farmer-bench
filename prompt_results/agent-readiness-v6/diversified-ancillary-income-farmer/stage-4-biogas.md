# Stage 4 — Biogas

Stage verdict: **Partially functional**.

## Scope

`build_digester`, `settle_biogas_revenue`, `apply_digestate`; herd-size gate, structure/NAV, annual idempotency, nutrient return.

## Evidence matrix

| Gate | Evidence in current source | Class |
|---|---|---|
| Exposed | `build_digester`, `settle_biogas_revenue`, `apply_digestate`; herd-size gate, structure/NAV, annual idempotency, nutrient return. | source-verified |
| Reachable | All three registered once in diversification.ts with enabling-tool hints. | source-verified |
| Executed | `buildDigester` gates on herd size; `applyDigestate` returns `NO_DIGESTATE_INPUT` with `settle_biogas_revenue` hint. | source-verified |
| Effective | `buildDigester` posts capital; `settleBiogasRevenue` credits cash revenue and non-cash digestate value; `applyDigestate` consumes the lot and calls soil nutrient logic. | source-verified |
| Observable/recoverable | Biogas status exposes annual settlement stamp and digestate lot. | source-verified |
| Settled/durable | Cash revenue posts once; digestate income is recognized at settlement, not use (F18-02). | source-verified |
| Repeatable/economical | Build a digester with sufficient herd, settle once and apply digestate to an eligible field; assert nutrient return and one cash posting. / Settle twice or apply digestate without a lot; assert `ALREADY_SETTLED`/`NO_DIGESTATE_INPUT` with no phantom income. | source-verified |

## Complete trace

- **Public tool / action and schema:** `build_digester`, `settle_biogas_revenue`, `apply_digestate`; herd-size gate, structure/NAV, annual idempotency, nutrient return.
- **Registration and availability predicate:** All three registered once in diversification.ts with enabling-tool hints.
- **Handler:** `buildDigester` gates on herd size; `applyDigestate` returns `NO_DIGESTATE_INPUT` with `settle_biogas_revenue` hint.
- **Engine mutation:** `buildDigester` posts capital; `settleBiogasRevenue` credits cash revenue and non-cash digestate value; `applyDigestate` consumes the lot and calls soil nutrient logic.
- **Scheduler / Night caller:** No live Night caller for biogas settlement: it is a manual annual tool, not an automatic pass.
- **Persisted state and invariants:** Digester/digestate records pass `assertDiversifiedState`; lot identity is preserved on consumption.
- **Observation / alert:** Biogas status exposes annual settlement stamp and digestate lot.
- **Ledger / NAV / settlement:** Cash revenue posts once; digestate income is recognized at settlement, not use (F18-02).

Exact source symbols: src/farmbench/engine/diversified-enterprises.ts#buildDigester; src/farmbench/engine/diversified-enterprises.ts#settleBiogasRevenue; src/farmbench/engine/diversified-enterprises.ts#applyDigestate; src/farmbench/engine/soil.ts#applyNutrients.

## Positive path

Build a digester with sufficient herd, settle once and apply digestate to an eligible field; assert nutrient return and one cash posting.

## Negative / guard path

Settle twice or apply digestate without a lot; assert `ALREADY_SETTLED`/`NO_DIGESTATE_INPUT` with no phantom income.

## Findings raised in this stage

none. See `findings-and-fixes.md` for the ranked fix and proposed regression scenarios.

## Evidence caveat

Source-only audit. No dispatcher call, `bun test`, CLI run or live provider was executed; runtime behavior is **not re-probed**. Persona parameters: --seed 1 (persona parameter recorded; dispatcher run NOT executed); ruleset standard; livestock detail herd; opening scenario default/base opening state; horizon 365 days (1460 ticks).
