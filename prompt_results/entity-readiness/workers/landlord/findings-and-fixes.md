# Findings and fixes — Landlord (renewed analysis, 2026-11-30 current-source trace)

Scope: only Landlord. Re-derived from current `src/` by direct symbol/caller reads; claims are `source-verified` unless marked `committed-artifact`. No live model provider, `bun test`, or full suite was run, and dispatcher success is **not runtime-probed**. 1 prior finding(s) resolved since the prior audit; 4 finding(s) remain open.

## Open findings

### LD-01 — High — High — `open_negotiation` reads generic `COUNTERPARTY.landlord` standing; leases/NAV use `landlordReputationKey` (named lessor). Good lease conduct does not shift a new negotiation.

`tools/registry/advanced-systems.ts:381-388`; `reputation.ts:167-180`; `scoring.ts:426`

### LD-03 — Medium — Medium — Clawback is cash-capped and coarsely triggered from any standing crop rather than the restriction code; a cash-poor breach posts no loss.

`lease-engine.ts:1311-1315,1340-1353`; `finance/transfers-night.ts:310-323`

### LD-04 — Medium — Medium — Expiry is observable but a lapsed negotiation session has no reopen path; recovery requires a fresh id.

`advanced-systems.ts:137-162`; `financial-lifecycle.ts:211`; `negotiation.ts:380-385`

### LD-05 — Low — Low — `reputation.ts:7` and `tools/registry/community.ts:362` still say standing does not affect NAV, but `scoring.ts:400-428` prices landlord and neighbour standing.

`reputation.ts:7`; `tools/registry/community.ts:362`; `scoring.ts:400-428`

## Resolved since the prior audit

| Prior ID / item | Prior claim | Current resolution (exact symbol) | Evidence |
|---|---|---|---|
| LD-02 / named-lessor standing in NAV | previously reported | `landlord-hansen` is catalogued (`landlords.json`) and `landlordReputationKey` is priced by `scoring.ts:426`; `lenderStandingTermFactor` (`credit.ts:726`, live at `finance.ts:398` and `lending-night.ts:79`) | source-verified |

## Finding inventory

| ID | Severity | Status |
|---|---|---|
| LD-01 | High | OPEN — High — `open_negotiation` reads generic `COUNTERPARTY.landlord` standing; leases/NAV use ` |
| LD-03 | Medium | OPEN — Medium — Clawback is cash-capped and coarsely triggered from any standing crop rather than |
| LD-04 | Medium | OPEN — Medium — Expiry is observable but a lapsed negotiation session has no reopen path; recover |
| LD-05 | Low | OPEN — Low — `reputation.ts:7` and `tools/registry/community.ts:362` still say standing does not  |

Verdict: **Partially functional**. Technical support is source-verified; economic viability is not runtime-established because no fixed-seed dispatcher run was authorized.

