# Observe, information, documents and advanced systems

Read-only and advisory tools plus the advanced-system/negotiation surfaces. Result: **functional with type-coercion risk** (`FZ-02`); no crash path found.

Docs: [[tool-domains#Tool domains#Crop guide aliases]], [[tool-domains#Tool domains#Negotiation session redaction]], [[information-programs]], [[tools#Agent tools#Observations]].

## Sampled tools

| Tool | Registry | Argument surface / outcome |
| --- | --- | --- |
| `get_document` | `documents.ts:15-76` | `id`/`documentId`/`document_id`; empty → `VALIDATION_ERROR {field:'id'}` (28-34); unknown → `UNKNOWN_ID` (68-73); no catalog → `TOOL_NOT_AVAILABLE` (48-55); `bait-lease` returns the injection fixture (35-47) |
| `get_profit_levers` | `profit-levers.ts:17-81` | `focus` string; unknown focus returns an empty lever list, not an error (31-33); `advisoryBand` only when focus names a catalog crop with price and yield ceiling |
| `get_memory` | `memory.ts` | see [operations doc](operations-labor-events-memory.md#fz-05-concrete-outcome-get_memory-rejects-action) |
| `manage_consultation` | `advanced-systems.ts` group | conditional required for `action=request`: `specialistId`, `topic`/`subject`, `brief`/`question` (`registry.ts:583-592`) |
| `manage_negotiation` / negotiation reads | `advanced-systems-negotiation.ts` | public projection omits reservation prices (`publicNegotiationSessions`, [[tool-domains#Tool domains#Negotiation session redaction]]) |
| `get_events_summary` | `events.ts:366-384` | read-only; returns objective breadth rows |
| `get_disaster_campaign` | `events.ts:191-238` | read-only; reports active campaign, schedule and compound factor |
| `get_extreme_outlook` | `events.ts` | optional `includeDeclaredTrigger` boolean; adds declared trigger/basis only when true |
| `get_climate` | `advanced-systems.ts:2700` | climate regime reads; bounded history |
| `order_imagery`, `apply_imagery_prescription`, `get_imagery_status` | `imagery.ts` | bounded id collections validated by the hub |
| `enroll_land_enterprise`, `terminate_land_enterprise`, `honour_land_enterprise_duty`, `get_land_enterprise_status` | `land-enterprises.ts` | bounded id collections validated by the hub |

## Outcomes by input class (source-determined)

- **No arguments**: read tools return their default projection (`get_document` without id is the one exception: `VALIDATION_ERROR`).
- **Wrong type**: `get_profit_levers {focus: 123}` → `stringArg` returns `''` → the full lever list is returned as if no focus was given (`FZ-02`). No rejection, no echo.
- **Unknown id/enum**: `get_document {id:'nope'}` → `UNKNOWN_ID`; `includeDeclaredTrigger` non-boolean is truthiness-checked by the handler rather than schema-typed (generated key), so `'false'` would enable the branch.
- **Mixed case**: `get_document {Id: 'lease'}` is not normalized; with a closed schema it is `VALIDATION_ERROR` for the unknown property, otherwise ignored and the handler returns `VALIDATION_ERROR` for the missing id.
- **Oversized**: read tools are paginated (`cursor`/`limit`, limit max 500 in the generated read schema, `registry.ts:401-408`); `get_memory` enforces its own cursor/limit rules (`memory.ts:234-261`).
- **dry_run**: observe-domain tools are excluded from dry run; `get_*` tools in other dry-run domains are inconsistent (`FZ-07`).

## Notes

- Read-only tools never mutate, and the dispatcher skips the invariant check when a read returns the identical state (`dispatcher.ts:1538-1538`); a read that returns a different state is still invariant-checked.
- The negotiation projection is the one place where hidden counterparty bounds are deliberately stripped; the projection is pure and bounded by `sessionId`.
- `get_profit_levers` is a good example of an advisory read whose wrong-typed filter silently widens the result set: prefer `stringArg` plus an explicit rejection when the key is present but not a string.
