# Fish price authority

## Evidence matrix

| Gate | Status | Evidence |
| --- | --- | --- |
| Exposed | Yes | `fishProvisionalPrice` is exported (`animal-enterprises.ts:80`). |
| Reachable | Yes | Harvest and `sell_fish` call it (`:1369`, `:1618`, `:1630`). |
| Executed | Not re-probed | Runtime not re-probed. |
| Effective | Partial | Catalog row wins when present, but an engine fallback exists (`:86-106`). |
| Observable/recoverable | Partial | The result carries `source: 'catalog' | 'provisional'`; no rejection code. |
| Settled/durable | Yes | Price is used in settlement. |
| Repeatable/economical | Yes | Pure lookup in `PROVISIONAL_REGISTER`. |

## Trace

- Tool/schema: `sell_fish`, harvest.
- Registration/availability: `fishProvisionalPrice()`.
- Handler: find `fish-cents-per-lb` in `PROVISIONAL_REGISTER`; parse value; else return `FISH_CENTS_PER_LB`.
- Engine mutation: settlement posts the fish sale.
- Scheduler/Night caller: pond harvest / sale.
- Persisted state/invariants: pond and lot.
- Observation/alert: pond grade and outlet refusal alerts.
- Ledger/NAV: sale proceeds.
- Source symbol: `src/farmbench/engine/animal-enterprises.ts#fishProvisionalPrice`, `#FISH_CENTS_PER_LB`.
- Evidence class: source-verified.

## Result

Finding. Correction (enhancement pass): `lat.md/marketing-channels.md:149-151` does not describe the catalog as the single runtime authority - it documents "the engine fallback used only when no valid provisional row resolves". The catalog row exists (`src/farmbench/catalog/provisional.ts:829`). But `FISH_CENTS_PER_LB = 500` is still a live fallback (`animal-enterprises.ts:64`, `:101-106`): if the row is removed, renamed or made non-numeric, the engine silently prices fish at 500 instead of refusing. That is a convenient default at exactly the seam the probe targets. See finding F-52-1.
