# Gate — Reachable

Evidence class: **source-verified**. No runtime probe.

## Result

**Pass.**

| Check | Result | Evidence |
|---|---|---|
| `availableToolsForState` | pass | `phase: '*'` so `toolsForPhase` includes it in every phase; no `available` predicate; no `prerequisite`; not in `EMPLOYED_GATED_TOOLS`/`EXTERNAL_LABOR_GATED_TOOLS` |
| Opening state prerequisites | pass | `neighbour_coffee` costs 0¢ so no cash requirement; no certification/inventory/enabling tool needed; market price profiles exist (default `corn`) |
| Phase lock | pass | interactive morning/afternoon/evening; night is non-interactive but the tool is phase `'*'` (dispatch still blocks night for non-reads) |
| No caller-forged values | pass | `sourceId` and `topic` are resolved server-side; costs/lag/accuracy come from `PUBLISHED_ADVICE_SOURCES` |
| Discovery | partial | `get_advice` with no `source` returns the catalogue; the opening observation omits the `info` slice until `infoNetwork` exists (`NC-10`) |

See [02-zero-fee-access-and-real-cost.md](02-zero-fee-access-and-real-cost.md).

