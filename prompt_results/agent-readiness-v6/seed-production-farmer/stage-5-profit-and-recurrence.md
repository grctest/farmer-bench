# Stage 5 — Profit and recurrence — seed-production farmer

Verdict: **Not verifiable**. Evidence: **source-verified** for mechanics; economics **not verifiable**. Audit control: seed 1 (recorded, not executed), `standard`, `standard` scenario, 365 days / 1460 ticks.

## Evidence matrix

| Gate | Public action | Exact source symbol | Current behavior | Evidence |
|---|---|---|---|---|
| Settled | ledger / NAV | `engine/ledger.ts#postLedgerEntry`, `engine/scoring.ts#scoreFarmRun`, `engine/scoring-nav-helpers.ts#lotNavLines` | fine/relicense cash posts; no seed NAV bucket (SP-02) | source-verified |
| Durable | invariants | `engine/state/invariants.ts#assertStateInvariants`, `invariants-extra.ts#assertHistoryAndGradedLots` | generic guards, no runtime replay | source-verified |
| Repeatable | second seed year | `engine/specialty-contracts.ts` programme/lot seams | recurrence supported structurally | source-verified |

## Trace

- Seed-lot revenue settles through the specialty path (`tools/registry/markets-specialty.ts`), not a grain default; caller prices ignored via `settledLotPriceCents`.
- A second seed year reuses the SKU/isolation/refuge seams; invariants source-verified only.
- **Economic viability:** not computed — no fixed-seed run, no authorized probe; no profitability claim.

## Gaps

- SP-01 (Medium), SP-02 (Low), SP-03 (Low); no runtime replay.

## Verdict rationale

Mechanics are source-present, but seed-enterprise profit and terminal durability are explicitly not verifiable here.
