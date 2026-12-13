# 45 - Cull cow sale farmer audit (agent-sales-readiness-v2)

Audit of the cull-animal sale tech tree (no-counterparty outlet, engine price
curve, standstill gates, transport welfare) for agentic readiness over a
365-day season. Source-only audit: runtime behavior is **not re-probed** (see
`verification.md`).

## Stage documents

| Stage | Document | Headline result |
|---|---|---|
| 1 Orientation | `01-orientation.md` | Observation lists non-prime herds with cull class, lateness, quote and `manage_livestock action:sell`; it omits the second cull outlet and gate state. |
| 2 Cull selection | `02-cull-selection.md` | Cull class and lateness are state-derived and only worsenable by the caller; individual animal ids resolve. |
| 3 Engine price curve | `03-engine-price-curve.md` | `cullPriceCurve` is authoritative on `sell` but **bypassed** by the `cull_livestock` tool, which pays the flat base. |
| 4 Standstill gate | `04-standstill-gate.md` | `saleGateForHerd` blocks through `liveHeadSaleGateBlock` on both outlets. |
| 5 Transport welfare | `05-transport-welfare.md` | Transport condition/hours change proceeds, mortality, head and a welfare violation; the `cull_livestock` tool hard-codes them. |
| 6 Sale call | `06-sale-call.md` | `sellLivestock` is routed through `manage_livestock action=sell`; caller prices are ignored. |
| 7 Settlement ticket | `07-settlement-ticket.md` | Cash and herd state mutate with a book-value derecognition; no receipt id. |
| 8 Settlement and evidence | `08-settlement-and-evidence.md` | Real cash/NAV/standing effects; no runtime year replayed. |

## Findings and fixes

`findings-and-fixes.md` ranks every finding by severity with the exact
file/symbol fix. `verification.md` records method, constraints and caller
chains.
