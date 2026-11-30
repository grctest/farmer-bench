# Findings and fixes — Neighbour farmer (renewed analysis, 2026-11-30 current-source trace)

Scope: only Neighbour farmer. Re-derived from current `src/` by direct symbol/caller reads; claims are `source-verified` unless marked `committed-artifact`. No live model provider, `bun test`, or full suite was run, and dispatcher success is **not runtime-probed**. 2 prior finding(s) resolved since the prior audit; 3 finding(s) remain open.

## Open findings

### NF-04 — High — High — No authorized fixed-seed 365-day run; relationship profitability not runtime-probed.

### NB-03 — Low — Low — NAV prices neighbour standing but donated points are undisclosed in `get_community`/`get_reputation`, whose description says relationships do not affect NAV.

`scoring.ts:400-422`; `tools/registry/community.ts:362`

### NF-03 — Low — Low — `sensitive_crop=false` for Hansen; spray relevance comes from farm kind and 0.8 km proximity, not a sensitive-crop flag. `COUNTERPARTY` has no dedicated neighbour key but dynamic `neighbour:<id>` entries exist.

`neighbours.json`; `reputation.ts:18-42`; `tools/registry/community.ts:303-329`

## Resolved since the prior audit

| Prior ID / item | Prior claim | Current resolution (exact symbol) | Evidence |
|---|---|---|---|
| NB-01 | generic `trade_with_neighbour` accepts non-commercial neighbour kinds | `TRADE_COUNTERPARTY_KINDS = ['farm','beekeeper']` (`community.ts:93-96`) enforced at `tools/registry/community.ts:803-810`, returning `INVALID_COUNTERPARTY` with `validKinds` | source-verified |
| NF-01/NF-02 (already resolved) | previously reported | unified public elevator queue; `communityTermsMultiplier` applied by `trade_with_neighbour` (`community.ts:130-140`); named standing exports `lenderStandingTermFactor` (`credit.ts:726`) and `regulatorStandingView` (`reputation.ts:434`) | source-verified |

## Finding inventory

| ID | Severity | Status |
|---|---|---|
| NB-03 | Low | OPEN — Low — NAV prices neighbour standing but donated points are undisclosed in `get_community`/ |
| NF-03 | Low | OPEN — Low — `sensitive_crop=false` for Hansen; spray relevance comes from farm kind and 0.8 km p |
| NF-04 | High | OPEN — High — No authorized fixed-seed 365-day run; relationship profitability not runtime-probed |
| NB-01 | — | RESOLVED in current source (see above) |

Verdict: **Partially functional**. Technical support is source-verified; economic viability is not runtime-established because no fixed-seed dispatcher run was authorized.

