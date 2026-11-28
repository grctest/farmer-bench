# Stage 8 — Profit and payback — high-input flower farmer

Verdict: **Not verifiable**. Evidence: **source-verified** for mechanics; economics **not verifiable**. Audit control: seed 1 (recorded, not executed), `standard`, `standard` scenario, 365 days / 1460 ticks.

## Evidence matrix

| Gate | Public action | Exact source symbol | Current behavior | Evidence |
|---|---|---|---|---|
| Settled | ledger / NAV | `engine/ledger.ts#postLedgerEntry`, `engine/scoring.ts#scoreFarmRun`, `engine/state/nav.ts#detailedNavSync` | generic inventory bucket for flower lots | source-verified |
| Durable | invariants | `engine/state/invariants-extra.ts#assertGreenhouseState`, `#assertExpansionState`, `#assertHistoryAndGradedLots` | structure/expansion/history guards present | source-verified |
| Repeatable | year boundary | `engine/flower-contract.ts#flowerCutCycleForYear` | cut cycle scoped by year | source-verified |

## Trace

- Cost side: transplants, structure capital, nightly energy, irrigation/fertigation, generic pollination, labour, holding decay — all source-present but not summed without a run.
- Revenue side: premium bunch cash via `florist_direct` at catalog `estimate`/`low` prices (committed-artifact).
- Payback: not claimed — no fixed-seed 365-day run, no authorized probe.
- Year boundary and invariants are source-verified only.

## Gaps

- HI-05 (pollination seam), HI-06 (cull outlet), AUD-02 (heat rule), AUD-01 (stale premise).

## Verdict rationale

All premium inputs have some live effect, but payback and terminal durability are explicitly not verifiable from a source-only audit.
