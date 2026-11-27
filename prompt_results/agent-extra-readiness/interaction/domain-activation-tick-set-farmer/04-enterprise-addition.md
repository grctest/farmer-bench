# Stage 4 — Enterprise addition

A concrete purchase must mutate real state so `activeDomains` grows from presence, not from a flag.

## Intent (docs)

`lat.md/catalog-domains.md` enumerates the catalog domains an activation draws from; `lat.md/state-model.md#Active domains` makes state presence authoritative.

## Source-verified tool paths

- `buy_livestock`: `src/farmbench/tools/livestock/livestock.ts:99-106` dispatches to `buyLivestock(state, args, context)`; it is available without a domain prerequisite (contrast `manage_water` at `:124-134`, which carries `prerequisite:'livestock'`). A successful buy appends to `state.livestock`, which is exactly the predicate `activeDomains` uses at `active-domains.ts:13-15`.
- `manage_bees action=establish`: `src/farmbench/tools/livestock/apiary.ts:45-52` dispatches `invokeApiaryTool`, whose establish branch appends colonies to `state.apiary` — the predicate for `apiary` and `bees` at `active-domains.ts:16-18`.
- `buy_machine`: `tools/registry/machinery.ts:864-899` resolves a catalog machine, checks tier qualification, and calls `buyMachine(...)` (`:1302`) which appends to `state.machinery.machines` — the predicate for `machinery` at `active-domains.ts:19-21`.
- `structures`/`storage` and `aquaculture` follow the same pattern through their builders and pond tools; `manure` activates on the MMP `initialFiledAt` written by compliance tools.

## Consequence

Each activation is a real state mutation that the next `buildObservation` (`observe.ts:2441`) reports as a new domain. No separate "activate domain" flag exists to drift out of sync.

## Verdict

**Functional.** Domain growth comes from state presence via public tools, as promised.
