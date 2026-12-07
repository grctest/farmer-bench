# Stage 1 - Tool exposure

Are the imagery order and prescription tools registered, routed and callable from a fixed-seed run?

## Evidence matrix

| Check | Result | Source | Evidence class |
| --- | --- | --- | --- |
| Tool entries defined | Pass | `src/farmbench/tools/registry/imagery.ts#imageryToolEntries` | source-verified |
| Entries assembled into registry | Pass | `src/farmbench/tools/registry.ts:157` (`...imageryToolEntries`) | source-verified |
| `order_imagery` phase | `M/A/E` | `registry/imagery.ts:29` | source-verified |
| `apply_imagery_prescription` phase | `M/A/E` | `registry/imagery.ts:60` | source-verified |
| `get_imagery_status` phase | `*`, read-only | `registry/imagery.ts:78-79` | source-verified |
| Handler wired to engine | Pass | `registry/imagery.ts:41` -> `orderImagery`; `:65` -> `applyImageryPrescription` | source-verified |

## Trace

- **Tool/schema**: three tools are declared with descriptions, domain `field_work`, and closed schemas derived from handler arg keys (`fieldId`/`field_id`, `productId`/`product_id`, `orderId`/`order_id`).
- **Registration/availability**: registry assembly imports the entries; phase gating admits the two mutating tools in Morning/Afternoon/Evening and the status tool in every phase.
- **Handler**: `order_imagery` validates the product id (`isImageryProductId`) and forwards to `orderImagery`; `apply_imagery_prescription` forwards to `applyImageryPrescription`; `get_imagery_status` maps retained orders with `expiresAt`, `daysToExpiry`, `fresh`, `advice`, plus `stale` count and `enablingTool`.
- **Engine mutation**: `orderImagery` appends an `ImageryOrder` and posts a balanced ledger entry (`professional_fees` debit, `cash` credit).
- **Scheduler/Night caller**: none - imagery is a same-phase action, not a Night settlement.
- **Persisted state/invariants**: orders live under `extendedSystems.imagery.orders`; `assertImageryState` validates the bounded array (`state/invariants-extra.ts:1675`).
- **Observation/alert**: `imageryAlerts` reaches `allAlerts` in `observe-views.ts:3406`.
- **Ledger/NAV**: cash is recomputed from the ledger after the posting; no NAV mint.

This stage is fully functional: the tools exist, are registered, and have live handlers.
