# Stage 7 — Profit allocation — mixed flower + oilseed farmer

Verdict: **Not verifiable**. Evidence: **source-verified** for mechanics; economics **not verifiable**. Audit control: seed 1 (recorded, not executed), `standard`, `standard` scenario, 365 days / 1460 ticks.

## Evidence matrix

| Gate | Public action | Exact source symbol | Current behavior | Evidence |
|---|---|---|---|---|
| Settled | ledger / NAV | `engine/ledger.ts#postLedgerEntry`, `engine/scoring.ts#scoreFarmRun`, `engine/state/nav.ts#detailedNavSync` | both enterprises land in generic inventory/cash lines | source-verified |
| Effective | allocation seam | lot `productId`, `unit`, `handlingClass` | contributions separable in state | source-verified |
| Durable | invariants | `engine/state/invariants.ts#assertStateInvariants` | generic guards | source-verified |

## Trace

- Intended reconciliation: flower seed/bunch revenue vs oilseed lb/IP revenue, shared labor, rotation effects — all separable only by lot metadata, not by dedicated NAV lines.
- Per-enterprise cash cannot be computed without a fixed-seed run.
- No runtime success claimed.

## Gaps

- No per-enterprise NAV line (shared with FF-05); source-only arithmetic cannot allocate shared labor cost.

## Verdict rationale

State carries enough metadata to distinguish the two enterprises, but profit allocation is explicitly not verifiable from source alone.
