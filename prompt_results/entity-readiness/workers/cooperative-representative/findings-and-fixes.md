# Findings and fixes — Cooperative representative (renewed analysis, 2026-11-30 current-source trace)

Scope: only Cooperative representative. Re-derived from current `src/` by direct symbol/caller reads; claims are `source-verified` unless marked `committed-artifact`. No live model provider, `bun test`, or full suite was run, and dispatcher success is **not runtime-probed**. 1 prior finding(s) resolved since the prior audit; 4 finding(s) remain open.

## Open findings

### CR-NORUN — High — High — No authorized fixed-seed 365-day run; relationship profitability not runtime-probed.

### CR-01 — Medium — Medium — Premium is gated by the trusted buyer band (≥85) rather than the published neighbour band; a high-standing member below 85 gets no premium.

`tools/registry/community.ts:534-542`; `reputation.ts:96-103`; `markets.json:46`

### CR-02 — Medium — Medium — Community authority defaults to `ORG_OWNER_ID` when `actingAs` is omitted; `canSupervise` only runs for a non-owner id.

`tools/registry/community.ts:184-191`

### NB-03 — Low — Low — NAV prices neighbour standing but donated points are undisclosed; `get_community` says relationships do not affect NAV.

`scoring.ts:400-422`; `tools/registry/community.ts:362`

## Resolved since the prior audit

| Prior ID / item | Prior claim | Current resolution (exact symbol) | Evidence |
|---|---|---|---|
| NB-01 | generic trade accepts non-commercial neighbour kinds | `TRADE_COUNTERPARTY_KINDS = ['farm','beekeeper']` (`community.ts:93-96`) enforced at `tools/registry/community.ts:803-810`, returning `INVALID_COUNTERPARTY` with `validKinds` | source-verified |

## Finding inventory

| ID | Severity | Status |
|---|---|---|
| CR-01 | Medium | OPEN — Medium — Premium is gated by the trusted buyer band (≥85) rather than the published neighb |
| CR-02 | Medium | OPEN — Medium — Community authority defaults to `ORG_OWNER_ID` when `actingAs` is omitted; `canSu |
| CR-NORUN | High | OPEN — High — No authorized fixed-seed 365-day run; relationship profitability not runtime-probed |
| NB-03 | Low | OPEN — Low — NAV prices neighbour standing but donated points are undisclosed; `get_community` sa |
| NB-01 | — | RESOLVED in current source (see above) |

Verdict: **Partially functional**. Technical support is source-verified; economic viability is not runtime-established because no fixed-seed dispatcher run was authorized.

