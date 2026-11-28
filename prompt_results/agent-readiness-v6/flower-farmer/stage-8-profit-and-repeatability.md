# Stage 8 — Profit and repeatability — cut-flower farmer

Verdict: **Not verifiable**. Evidence: **source-verified** for mechanics; economic result **not verifiable** (no run executed). Audit control: seed 1 (recorded, not executed), ruleset `standard`, opening scenario `standard`, horizon 365 days / 1460 ticks.

## Evidence matrix

| Gate | Public action | Exact source symbol | Current behavior | Evidence |
|---|---|---|---|---|
| Settled | ledger | `engine/ledger.ts#postLedgerEntry` | cut/sale cash posts once per settlement | source-verified |
| Settled | NAV | `engine/scoring.ts#scoreFarmRun`, `engine/state/nav.ts#detailedNavSync`, `engine/scoring-nav-helpers.ts#lotNavLines` | flower lots counted in generic `inventory` bucket | source-verified |
| Durable | invariants | `engine/state/invariants.ts#assertStateInvariants`, `invariants-extra.ts#assertHistoryAndGradedLots` | generic lot/history guards; no flower branch | source-verified |
| Repeatable | year boundary | `engine/flower-contract.ts#flowerCutCycleForYear`, `FlowerCuttingState` | cut counter scoped by `yearIndex`; field history once per year | source-verified |

## Trace

- Revenue path: `florist_direct` premium (18%, committed-artifact) → state-derived price → single cash post → generic NAV inventory line.
- Cost path: seed/plug input, generic work-order labor/energy, holding defaults; no per-cut labor charge (see seasonal-labor folder).
- Repeatability: a second planting-to-sale cycle follows the same catalog-driven functions; year boundary resets the cut cycle.
- **Economic viability:** not computed — no fixed-seed 365-day run was executed and no operator authorization was given for a probe. Source arithmetic alone cannot prove persona profitability.

## Gaps

- FF-05 (Low): no flower NAV bucket for per-enterprise reporting.
- No runtime replay; guard paths are fail-closed in source but unprobed.

## Verdict rationale

Mechanics are source-present, but profitability and terminal-state durability across a real 365-day run are explicitly not verifiable from this source-only audit.
