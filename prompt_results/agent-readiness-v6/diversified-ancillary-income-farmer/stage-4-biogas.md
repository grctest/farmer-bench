# Stage 4 — Biogas

Stage verdict: **Partially functional** (F18-02, Medium). Evidence: **source-verified**.

## Scope

`build_digester`, `settle_biogas_revenue`, `apply_digestate`; herd-size gate, structure/NAV, annual revenue idempotency, nutrient return and any live Night caller.

## Evidence matrix

| Gate | Evidence in current source | Class |
|---|---|---|
| Exposed | digester tools registered once. | source-verified |
| Reachable | Herd-size prerequisite; structure/capital gates. | source-verified |
| Executed | `buildDigester`/`settleBiogasRevenue`/`applyDigestate` mutate state. | source-verified |
| Effective | `settleBiogasRevenue` credits non-cash digestate value to `other_income` at settlement (F18-02). | source-verified |
| Observable/recoverable | Digester status and digestate lot observable. | source-verified |
| Settled/durable | Revenue posts once; digestate lot consumed at use. | source-verified |
| Repeatable/economical | Annual idempotency holds; income timing mismatch persists (F18-02). | source-verified |

## Complete trace

- **Public tool / action and schema:** `build_digester`, `settle_biogas_revenue`, `apply_digestate`.
- **Registration and availability predicate:** `diversificationToolEntries`; herd size.
- **Handler:** `buildDigester` posts structure/capital; `settleBiogasRevenue:999-1078` posts annual revenue and credits digestate inventory value at settlement (1035-1051).
- **Engine mutation:** Digestate lot created; `applyDigestate:1125-1155` consumes it via `applyNutrients`.
- **Scheduler / Night caller:** Annual settlement tool; no double caller.
- **Persisted state and invariants:** `assertDiversifiedState`; structure/NAV buckets.
- **Observation / alert:** Digester status and digestate lot observable.
- **Ledger / NAV / settlement:** `other_income` credited for digestate value at settlement without matching production-cost charge (F18-02).

Exact source symbols: src/farmbench/engine/diversified-enterprises.ts#buildDigester / #settleBiogasRevenue:999-1078 / #applyDigestate:1125-1155; src/farmbench/engine/soil.ts#applyNutrients.

## Positive path

Build a digester with sufficient herd, settle revenue and apply digestate; assert nutrient return and cash reconciliation.

## Negative / guard path

Settle with no herd/digestate use; assert no `other_income`/inventory value appears from the coproduct alone (currently it does — F18-02).

## Findings raised in this stage

F18-02. See `findings-and-fixes.md` for the ranked fix and proposed regressions.

## Evidence caveat

Source-only audit at commit `b22a8a34` (re-verified after `d65e9624`; `diversified-enterprises.ts` unchanged). No dispatcher, `bun test`, CLI or live provider run; runtime **not re-probed**. Persona: `--seed 1` (recorded, not executed); `standard` ruleset; `herd` detail; default opening; 365 days (1460 ticks).
