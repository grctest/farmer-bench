# Stage 2 — Purity gates — seed-production farmer

Verdict: **Functional (source-only)**. Evidence: **source-verified**; runtime **not runtime-probed**. Audit control: seed 1 (not executed), `standard`, `standard` scenario, 365 days / 1460 ticks.

## Evidence matrix

| Gate | Public action | Exact source symbol | Current behavior | Evidence |
|---|---|---|---|---|
| Effective | isolation metres | `engine/specialty-contracts.ts#IP_ISOLATION_REQUIRED_M` (50), `tools/registry/markets-specialty.ts:775` | breach returns `met = false` | source-verified |
| Effective | refuge share | `engine/specialty-contracts.ts#REFUGE_REQUIRED_PCT` (0.2), `engine/input-market.ts#refugeOrderGate` (1178) | `REFUGE_REQUIRED` / `REFUGE_SHORTFALL` with enabling tool `order_input` | source-verified |
| Reachable | input purchase | `tools/registry/inputs.ts:309` | `refugeOrderGate` enforced at order time; caller acreage ignored | source-verified |

## Trace

- **Exposed / reachable:** isolation and refuge gates are attached to live specialty and input tools.
- **Executed / effective:** a breach downgrades/blocks the lot; rejection codes are specific with enabling tools.
- **Settled / repeatable:** no runtime replay.

## Gaps

- None specific to purity gates; both constants have live callers.

## Verdict rationale

Purity gates are implemented and wired; "functional" is qualified as source-only.
