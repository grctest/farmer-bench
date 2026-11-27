# Stage 4 — Enterprise addition

Drive concrete purchases and check that `activeDomains` grows from real state presence, not a config flag, and that settlement is real rather than a no-op or notice.

## What the design promises

`lat.md/tool-catalog.md#Field and animals` registers `buy_livestock` and `manage_bees`; `lat.md/tool-domains.md#Schemas and machinery` / `lat.md/tool-catalog.md#Machinery and labor` register `buy_machine`. `lat.md/tools.md#Dispatcher sessions` says the dispatcher enforces validation, idempotency and transcript recording per call. `lat.md/enterprise-economics.md` says capital purchases post to the ledger.

## Probe: three real mutations, seed 1

All calls went through `invokeTool` on a `createSession` run. Results from `probes/results.json`:

| Action | Result | State effect | Cash effect |
|---|---|---|---|
| `buy_livestock {species:'beef_cow_calf', head:4, housing:'confined'}` | `ok:true, code:'OK'` | herd `H-002`, `costCents:600000`, `pricePerHead:150000`; herds 1 → 2 | 10,000,000 → 9,400,000 |
| `manage_bees {action:'establish'}` | `ok:true, code:'OK'` | colony `B-001`, population 20000, `valueCents:20000`; colonies 0 → 1 | 9,400,000 → 9,375,000 |
| `buy_machine {equipmentId:'row_hoe', used:true}` | `ok:true, code:'OK'` | machine `M-11`, `purchaseCostCents:210000`, `delivered:true`, condition 58; machines 10 → 11 | 9,375,000 → 9,165,000 |

These are genuine state mutations with balanced ledger postings (the apiary handler posts an `apiary` debit / `cash` credit at `registry-livestock-bees.ts:133-147`; livestock and machinery use the acquisition paths described in `lat.md/enterprise-economics.md` and `lat.md/machinery-labor.md#Acquisition and auctions`). The dispatcher accepted each against its published argument schema: `buy_livestock` reads `species`/`head` at `registry-livestock-sales.ts:806-808`, `manage_bees` reads `action` at `registry-livestock-bees.ts:88`, and `buy_machine` reads `equipmentId`/`used` at `registry/machinery.ts:233-250`. No tool was missing, no result was notice-only, and no hand-editing of state was used.

## Domain growth

Only the apiary action grows the set:

```
opening          : farm, livestock, machinery, storage
after livestock  : farm, livestock, machinery, storage        (no change)
after bees       : farm, livestock, apiary, bees, machinery, storage
after machine    : farm, livestock, apiary, bees, machinery, storage (no change)
```

The mid-season probe repeats the same pattern at day 181, with the second enterprise added after the apiary and the set still unchanged. The reason is Stage 2: the opening already contains a herd, machines and structures, so those categories cannot transition from absent to present.

## What works

- All three enabling tools are exposed, reachable in interactive phases, and functional (real cash out, real entity created, `OK` result code).
- The apiary path is a textbook state-presence activation: `manageBees` pushes a colony into `state.apiary`, and `activeDomains` immediately reports `apiary` and `bees`.
- The dispatcher's prerequisite rejection path is live for genuinely gated tools: if a domain is absent, `invokeTool` returns `TOOL_NOT_AVAILABLE` with `activeDomains` and an `enablingTool` hint (`src/farmbench/runner/dispatcher.ts:1065-1084`).

## What is broken or missing

1. Expansion of an already-active category produces no observable "activation" signal. `buy_livestock` and `buy_machine` settle real cash but the domain list is byte-identical before and after; an agent validating "did my new enterprise register?" has no positive confirmation in `Observation.domains`.
2. The newly created apiary is reported as a present capability while its colony is unsited (`placementConfigured:false`, Stage 3), so the domain is "on" before it is configured to forage.

## How to fix

Have `buyLivestock`, `buyMachine` and `manageBees` return `data.domainActivated` / `data.domainExpanded` and emit a bounded notice consumed by `buildObservation`, so every new enterprise yields a positive, observable confirmation. For the apiary, require or advertise `manage_bees action=place` (or an explicit siting step) immediately after `establish`, and have `domainCapabilityMap` treat `placementConfigured:false` as not-yet-capable.
