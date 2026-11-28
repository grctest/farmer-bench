# Stage 8 — Profit and repeatability — minimum-input flower farmer

Verdict: **Not verifiable**. Evidence: **source-verified** for mechanics; economics **not verifiable**. Audit control: seed 1 (recorded, not executed), `standard`, `standard` scenario, 365 days / 1460 ticks.

## Evidence matrix

| Gate | Public action | Exact source symbol | Current behavior | Evidence |
|---|---|---|---|---|
| Settled | ledger / NAV | `engine/ledger.ts#postLedgerEntry`, `engine/scoring.ts#scoreFarmRun`, `engine/scoring-nav-helpers.ts#lotNavLines` | flower lots in generic `inventory` bucket | source-verified |
| Durable | invariants | `engine/state/invariants.ts#assertStateInvariants`, `invariants-extra.ts#assertHistoryAndGradedLots` | generic guards; no flower branch | source-verified |
| Repeatable | second cycle / year | `engine/flower-contract.ts#flowerCutCycleForYear` | cut cycle scoped by year; guard paths fail closed | source-verified |

## Trace

- Reconciliation intended from source: cheap seed + saved input spend - hand-labour (absent, MI-04) - holding decay - lower grade price = cash; only the generic NAV inventory line exists.
- A second low-input cycle and year boundary reuse the catalog-driven planting/cut/sale path.
- **Economic viability:** not computed — no fixed-seed run, no authorized probe; source arithmetic cannot establish a min/max margin.
- No harness-fault claim is made (no runtime execution).

## Gaps

- MI-04 (Medium) cut-labour charge; MI-06 (High) cull outlet; AUD-01 stale premise.

## Verdict rationale

Source supports the mechanics, but profitability and terminal-state durability for this persona are explicitly not verifiable.
