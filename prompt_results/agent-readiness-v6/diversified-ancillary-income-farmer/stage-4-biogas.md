# Stage 4 — Biogas

Audit frame: `--seed 1` (recorded, not executed) · `standard` · default opening · 365 days. Evidence **source-verified** unless labelled; runtime not re-probed.

Stage verdict: **Partially functional** (F18-02, Medium).

## Scope

`build_digester`, `settle_biogas_revenue`, `apply_digestate`; herd-size gate, structure/NAV, annual revenue idempotency, nutrient return and live callers.

## Evidence matrix

| Gate | Current-source evidence | Exact source symbol | Class | Verdict |
|---|---|---|---|---|
| Exposed | Three tools registered once. | `src/farmbench/tools/registry/diversification.ts#diversificationToolEntries` | source-verified | Pass |
| Reachable | `build_digester` gated on herd size; `settle_biogas_revenue` requires a digester. | `diversified-enterprises.ts#buildDigester` / `#settleBiogasRevenue:1004-1014` | source-verified | Pass |
| Executed | Build posts structure/capital; settlement posts revenue and creates DIGESTATE lot; apply consumes lot via soil nutrients. | `diversified-enterprises.ts#buildDigester` / `#settleBiogasRevenue:1015-1088` / `#applyDigestate:1091-1201`; `soil.ts#applyNutrients` | source-verified | Pass |
| Effective | Flat annual revenue and nutrient return are real; but digestate value is recognized as `other_income` at settlement without cost-of-production debit (F18-02). | `diversified-enterprises.ts:1035-1051`; `DIGESTATE_VALUE_CENTS_PER_KG:289` | source-verified | Fail (F18-02) |
| Observable / recoverable | `ALREADY_SETTLED` and `NO_DIGESTATE_INPUT` typed rejections with enabling tools. | `diversified-enterprises.ts:1012-1013,1131-1133` | source-verified | Pass |
| Settled / durable | Once-per-year stamp; lot consumed once; but income/inventory value can appear without cash or use. | `diversified-enterprises.ts:1052-1088` | source-verified | Partial |
| Repeatable / economical | Second-year settlement structurally available; revenue/digestate economics not probed. | README.md | committed-artifact | Not verifiable |

## Complete trace

- **Public tool / action and schema:** `build_digester`, `settle_biogas_revenue`, `apply_digestate`.
- **Registration / availability predicate:** herd size, digester presence.
- **Handler:** `settleBiogasRevenue` posts cash revenue (1023-1033) and a second entry debiting `inventory`/crediting `other_income` for digestate (1035-1051), then appends a `DIGESTATE` lot.
- **Engine mutation:** digester `lastSettledYearIndex`, inventory lot, ledger/cash persisted.
- **Scheduler / Night caller:** settlement is a manual tool; no live Night caller for annual biogas revenue.
- **Persisted state / invariants:** digester records bounded.
- **Observation / alert:** typed rejection codes.
- **Ledger / NAV / settlement:** cash from annual revenue; inventory/other_income from digestate at settlement (F18-02).

## F18-02 (Medium) — digestate income at settlement

`diversified-enterprises.ts:1035-1051` credits `other_income` for the digestate coproduct's book value with no matching production-cost debit, raising income and inventory value without cash; the lot is consumed later by `applyDigestate`. Fix and regressions in [findings-and-fixes.md](findings-and-fixes.md).

## Positive path

Settle biogas, consume the digestate lot; assert net income ties to cash plus realized coproduct use.

## Negative / guard path

Settle with no herd/digestate use; currently inventory/other_income value appears from the coproduct alone (F18-02).

## Findings raised in this stage

- **F18-02 (Medium)** — source-verified.

## Evidence caveat

Source-only at `b170effb`; runtime **not re-probed**.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Fully functional in current source (no open finding maps to this stage). Current relevant symbols: `src/farmbench/engine/diversified-enterprises.ts#DIGESTATE_HANDLING_COST_CENTS_PER_KG`, `src/farmbench/engine/power-system.ts#GENERATOR_REGISTRATION_KW`, `src/farmbench/engine/power-system.ts#GENERATOR_REGISTRATION_FUEL_L`. Historical stage analysis above is retained; no runtime probe was run.
