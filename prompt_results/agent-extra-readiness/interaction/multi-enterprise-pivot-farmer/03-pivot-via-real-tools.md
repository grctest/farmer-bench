# 03 — Pivot via real tools

**Question:** use `buy_livestock`, `manage_bees` establish, `buy_machine` and `buy_land`; confirm
each tool is routed and mutates state.

## Tool entry points (source-verified)

| Tool | Definition | Domain | Order | Prerequisite gate |
|---|---|---|---|---|
| `buy_livestock` | `src/farmbench/tools/livestock/livestock.ts:145` | livestock | 81.1 | none (purchase activates the domain) |
| `manage_bees` | `src/farmbench/tools/livestock/apiary.ts:46` | apiary | 82 | none |
| `buy_machine` | `src/farmbench/tools/registry/machinery.ts:874` | machinery | 44 | none |
| `buy_land` | `src/farmbench/tools/registry/leases.ts:933` | leases | 29 | none |

All four are in `TOOL_REGISTRY` and returned by `availableTools(session)` before any pivot (520
tools available pre and post; see [verification.md](verification.md)). The dispatcher routes them
through `invokeTool` → `invokeToolCore` → the registry handler; the ledger/handler mutation is what
settles state.

## What works (runtime-probed, seed `"1"`)

| Call | Result | State mutation observed |
|---|---|---|
| `manage_bees {action: "establish"}` | `OK`, colony `B-001` | apiary 0 → 1 |
| `buy_livestock {species: "beef_cow_calf", head: 6}` | `OK`, herd `H-002` | herds 1 → 2 |
| `buy_machine {equipmentId: "subsoiler", used: true}` | `OK`, `M-1` | machines 10 → 11 |
| `buy_land {parcelId: "home_place_40"}` | `OK`, buyout | parcel tenure `leased → owned`, lease retired |

- Each call returns real costs and ledger settlement (e.g. `buy_livestock` reports
  `totalCostCents: 906480`; `buy_land` reports `totalCents: 7344000`); cash moves accordingly.
- `assertDomainCapabilities` and `assertStateInvariants` still pass immediately after the four
  purchases.

## What is broken or missing for an AI agent

- No tool is missing, unrouted, or notice-only. The pivot tools are reachable without a
  precondition and each produces a real state change.
- The only friction observed is argument knowledge, not wiring: `buy_machine` needs a real catalog
  `equipmentId` (e.g. `subsoiler`; a guessed id such as `tractor_100hp` returns
  `UNKNOWN_EQUIPMENT`), and `buy_land` requires a catalog parcel id (the opening
  `home_place_40` is a leased starting parcel that can be bought out).
- The land purchase mutates land state but, per [04-domain-growth.md](04-domain-growth.md), does
  not add an activation domain — see F2.

## How to fix

- Nothing to fix in routing or mutation. (Optional DX improvement: consider surfacing the nearest
  valid `equipmentId` in the `UNKNOWN_EQUIPMENT` error, which currently only echoes the bad id.)

## Evidence

- `source-verified`: the four tool definitions above, plus `src/farmbench/tools/registry.ts`
  (`TOOL_REGISTRY`) and `src/farmbench/runner/dispatcher.ts` `invokeTool`/`invokeToolCore`.
- `runtime-probed`: `/tmp/probe-pivot-full.seed1.ts` (seed `"1"`), outputs in
  [verification.md](verification.md).

