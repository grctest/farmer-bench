# Stage 4: Sale tool

Is `sellFinishedGoodLot` exposed, reachable and posted to cash through the dispatcher?

## Design intent

lat.md/tool-domains#Registry groups: tool names in docs vs private helpers in source.

## Source-verified evidence

- `sellFinishedGoodLot` (`markets.ts:111-211`) is a **private helper**, not a named tool. It is reached only through the public `sell_product` tool (`:654-696`, call at `:675`).
- The helper checks price, inventory, lien, origin batch/provenance and food-safety blocks before posting `sellSpotLot` and refreshing cash (`:181-210`).
- No dispatcher entry literally named `sellFinishedGoodLot` exists in `src/farmbench/tools/registry/`.

## Verdict

PARTIAL — settlement is reachable via `sell_product`; the prompt-cited tool name is stale.

## Finding (LOW)

`sellFinishedGoodLot` is a private helper, not an exposed tool; an agent searching the tool registry for that name will not find it.

**Evidence:** markets.ts:111,654-696; registry.ts (no such tool)

**Fix:** Either expose a named `sell_finished_good_lot` tool that delegates to the helper, or update the prompt/docs to name `sell_product` as the public entry point.

---

Back to [README](README.md) · [Findings and fixes](findings-and-fixes.md)
