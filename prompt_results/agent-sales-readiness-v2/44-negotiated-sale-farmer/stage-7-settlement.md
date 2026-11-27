# Stage 7: Settlement

Does `settle_negotiated_sale` post real cash or a receivable at the agreed price?

## Design intent

lat.md/marketing-channels#Negotiated sale sessions and settlement.

## Source-verified evidence

- `settle_negotiated_sale` (`advanced-systems.ts:532-669`) consumes the agreed lot via `sellSpotLot` (`:625-636`), records buyer reputation via `recordBuyerSale` (`:637-641`) and marks the session `settled` (`:642-653`) with `ALREADY_SETTLED` replay protection (`:568-574`).
- Buyer-standing blocks are checked before posting (`:612-624`) with `enablingTool`.
- The tool is spread into the registry from `advanced-systems.ts` (`src/farmbench/tools/registry.ts`, advanced system entries); its `schemaWithExtraArgs('settle_negotiated_sale', 'negotiation', {priceCents})` at `:538` draws keys from `fallbackArgKeysFor`, which for this tool has no JSON entry and therefore relies on `COMMON_TOOL_ARG_KEYS` (includes `sessionId`, `lotId`, `quantity`).

## Verdict

WORKS (cash posting) / LOW (tool-specific provider schema entry missing).

## Finding (LOW)

`settle_negotiated_sale` has no per-tool entry in `input-schema-fallbacks.json`; its provider schema relies on the shared common-key vocabulary.

**Evidence:** advanced-systems.ts:538; input-schema-fallbacks.json (no entry); input-schema-fallbacks.ts:881-899

**Fix:** Add a `settle_negotiated_sale` entry with its actual handler keys (`sessionId`, `lotId`, `quantity`, `priceCents`) so the advertised schema is not dependent on common-key coverage.

---

Back to [README](README.md) · [Findings and fixes](findings-and-fixes.md)
