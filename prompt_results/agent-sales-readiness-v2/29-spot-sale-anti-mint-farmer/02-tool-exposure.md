# Stage 2 - Tool exposure

Question: is `sell_spot` registered, routed by the dispatcher and callable from a fixed-seed run?

## Evidence chain

- Handler: `sellSpotToolEntries` (`src/farmbench/tools/registry/markets-tool-sell-spot.ts:126-...`), tool `sell_spot` at `:134`, domain `markets`, action `sell_spot`, phase `E`.
- Registration: the entries are spread into the registry (`src/farmbench/tools/registry.ts`, same pattern as the other market entries), and the tool name appears in the provider-visible surface (tools are listed from the registry at construction).
- Routing: tool invocation resolves by name through the dispatcher/registry; `sell_spot` has no separate route file, it is one registry entry.
- Fixed-seed run: the tool reads `context?.seed` for the certification and residue draws (`markets-tool-sell-spot.ts:395, 401`), defaulting to `'farmbench'` when absent, so it is callable in a seeded run.

## What works

The tool is a first-class registry entry with a real handler and no stub; the dispatcher route is the standard registry lookup.

## What is broken or missing

- The tool is phase `E` only, so an agent cannot sell at morning or afternoon; that is a policy choice but it narrows the sale window.
- No tool-level preflight (dry run) exists: the only way to see the exact settled ticket is to sell.
- The description does not mention that `product` routes into the livestock-product settlement or that price fields are rejected; an agent learns by error.

## Agent impact

Reachable and callable, but with a one-shot, no-preview interface.

## Fix

Document the accepted identifiers and the price-rejection rule in the tool description, and add a `dryRun: true` mode that returns the quote/ticket without consuming inventory.
