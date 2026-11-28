# Stage 4 — Pollination — honey farmer

**Verdict: Fully functional. Evidence: source-verified.**

`manage_bees offers/accept_contract/inspect_contracts` must trace offer discovery, `hiveCount`/`effectiveHives`/`requiredHivesPerAcre`, reserved colonies, field seams, windows, delivery evidence and booking-fee/revenue settlement.

## Evidence matrix

| Gate | Symbol / action | Current source | Evidence |
|---|---|---|---|
| Exposed | `manage_bees offers/accept_contract/inspect_contracts` | `tools/livestock/registry-apiary-contracts.ts` | source-verified |
| Engine | `engine/bees.ts#pollinationFactor`, `#effectiveHives`, `#requiredHivesPerAcre` | live crop-completion/observation callers (`crop-completion.ts:2129`) | source-verified |
| Settlement | `engine/bees.ts:1525,1556,1574` | `settlementKind: 'delivery' | 'booking'`, booking fee note when no hives delivered | source-verified |
| Disclosure | `inspect_contracts` returns raw contracts (`:227–232`) | includes `settlementKind` | source-verified (HNY-05 resolved) |
| Invariant | `engine/state/invariants-livestock.ts#assertApiaryContracts` | `:543,571` | source-verified |

## Trace

- **Exposed / reachable:** offers require catalog colony config; contracts require accepted standing.
- **Executed / effective:** reserved colonies and field seams consumed; missed contracts affect standing; delivery vs booking economics derived from persisted evidence.
- **Observable / recoverable:** `inspect_contracts` now exposes settlement kind; rejections name enabling tools.
- **Settled / durable:** booking fee or revenue posts once; invariant holds.
- **Repeatable:** second contract cycle works.

## What works
Both stale gaps are fixed: settlement kind is visible in contract rows, and capacity ceilings are published.

## What is broken or missing
No active finding at this stage.

## How to fix
None required.
