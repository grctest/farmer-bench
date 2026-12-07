# Stage 1 — Orientation

Does the agent see enrolled enterprises, credit balances, verification and NAV treatment?

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Yes | `get_ecosystem_markets` |
| Reachable | Yes | advanced-systems group |
| Executed | Read-only | source-verified |
| Effective | Yes | per-record credits, NAV, pending clawback |
| Observable | Yes | status, term, rejection reason |
| Settled | n/a | read |
| Repeatable | Yes | pure read |

## Trace

- Tool: `get_ecosystem_markets` (`src/farmbench/tools/registry/advanced-systems.ts:253`).
- Handler: maps records, computing `ecosystemNavCents` (`:272`) and `ecosystemPendingClawbackCents` (`:276`) per program.
- Observation: NAV breakdown exposes ecosystem credits (`src/farmbench/tools/registry/observability.ts:1377`).
- Source symbols: `src/farmbench/tools/registry/advanced-systems.ts:253`, `:272`, `:276`.
- Evidence class: source-verified.

## Notes

Orientation covers the full record lifecycle (status, term, verified credits, NAV, projected clawback) and names the enabling tools for rejection reasons.
