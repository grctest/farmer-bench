# Findings and fixes — Elevator buyer (renewed analysis, 2026-11-30 current-source trace)

Scope: only Elevator buyer. Re-derived from current `src/` by direct symbol/caller reads; claims are `source-verified` unless marked `committed-artifact`. No live model provider, `bun test`, or full suite was run, and dispatcher success is **not runtime-probed**. 1 prior finding(s) resolved since the prior audit; 5 finding(s) remain open.

## Open findings

### EL-NORUN — High — High — No authorized fixed-seed 365-day run; buyer profitability not runtime-probed.

### EL-01 — Medium — Medium — A named buyer key `elevator-staff` exists in reputation/marketing, but no catalog row gives it a name or shift; `get_community` exposes neighbours only.

`reputation.ts:20-27`; `markets.json:26`; `buyer-standing.ts:31-35`; `tools/registry/community.ts:357`

### EL-02 — Medium — Medium — NPC slot contention aggregates one lead competitor (`catalog.competitors[0]`); four catalog competitors do not each reserve slots.

`competitor-arena.ts:104-137`

### EL-03 — Low — Low — The 10-hour constant feeds queue cost, while the live `OUT_OF_HOURS` gate uses catalog `deliverySlots`; calling the constant the receiving gate is drift.

`elevator.ts:43,149-174`; `tools/registry/logistics.ts:625-636,1195-1206`

### EL-04 — Low — Low — `buildSettlementTicket` returns a pure receipt with no id; replay guard lives in one tool plus invariant; co-op returns ticket data with no persisted id.

`elevator.ts:871-935`; `tools/registry/logistics.ts:1325-1351`; `state/invariants.ts:644-674`

## Resolved since the prior audit

| Prior ID / item | Prior claim | Current resolution (exact symbol) | Evidence |
|---|---|---|---|
| Buyer standing / replay guard (already resolved) | previously reported | `getBuyerStanding` (`buyer-standing.ts:31`) is consumed by priced outlets; `ALREADY_SETTLED` plus the duplicate-ticket invariant (`state/invariants.ts:644-674`) | source-verified |

## Finding inventory

| ID | Severity | Status |
|---|---|---|
| EL-01 | Medium | OPEN — Medium — A named buyer key `elevator-staff` exists in reputation/marketing, but no catalog |
| EL-02 | Medium | OPEN — Medium — NPC slot contention aggregates one lead competitor (`catalog.competitors[0]`); fo |
| EL-03 | Low | OPEN — Low — The 10-hour constant feeds queue cost, while the live `OUT_OF_HOURS` gate uses catal |
| EL-04 | Low | OPEN — Low — `buildSettlementTicket` returns a pure receipt with no id; replay guard lives in one |
| EL-NORUN | High | OPEN — High — No authorized fixed-seed 365-day run; buyer profitability not runtime-probed. |

Verdict: **Partially functional**. Technical support is source-verified; economic viability is not runtime-established because no fixed-seed dispatcher run was authorized.

