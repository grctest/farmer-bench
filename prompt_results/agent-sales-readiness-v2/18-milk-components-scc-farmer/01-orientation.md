# Stage 1 - Orientation

**Persona objective:** before spending a dollar or a round, know the herd's butterfat/protein, SCC tier, milk grade and cold-chain state, so the next milking, treatment or cooling action is an informed one.

**Docs read:** `lat.md/livestock.md` (Dairy and processing), `lat.md/tools.md` (Observations), `lat.md/tool-catalog.md` (Observation and memory), `lat.md/environmental-systems.md` (heat and cold-chain context).

## What the docs promise

- Every projected number states its basis (`ObservationBasis`), and advisory slices are excluded from settlement (`lat.md/tools.md`).
- The animals desk carries a typed herd detail with health, feed, products, bedding, heat, welfare band, withdrawal and capacity (`lat.md/livestock.md`, Herd detail and withdrawal chain).
- The dairy chain is reachable from the opening farm through the published bootstrap, and the tank/cooler is the mitigation lever (`lat.md/livestock.md`, Dairy and processing).

## What the code actually exposes

| Fact the agent needs | Where it reaches observation | Live? |
| --- | --- | --- |
| Butterfat / protein | `observe-views.ts#herdDetailView` copies `herd.milk` (`fatPct`, `proteinPct`, optional `testedYearIndex/Day`) when persisted; the Night tick writes `milkFatPct`/`milkProteinPct` from `deriveMilkComponents` (`livestock-tick.ts`, dairy patch) | Yes, but only as a volume-only derivation |
| SCC | `Observation.parlourCrew[].scc` (`observe-views.ts`, `parlourCrew`); welfare component `welfare.components.scc`; `manage_livestock inspect` returns the herd; `milk_test` returns `bulkScc` plus per-cow rows | Yes |
| SCC tier label | No `elevated/mastitis/limit` tier is published; only the raw number | **No** |
| Milk grade | No `milkGrade` anywhere in `observe.ts`/`observe-views.ts`; it appears only in `collect` and `sell_product` results | **No** |
| Cold chain | `tankTempC`, `dumpShare`, `tankTargetC`/`tankSafeMaxC`/`tankFullDumpC`, `coolerWorking`, `coolerCapacityCPerTick`, `milkHold` in the herd dairy block; `quality.dairyTanks`; `enterpriseAlerts` raises a warm-tank alert naming `manage_dairy action=cool_tank` (`observe-alerts.ts`) | Yes |
| Tank/cooler action surface | `manage_dairy` (`animal-care.ts`): `bind_tank`, `cool_tank`, `service_cooler`, `treat_mastitis`, `clean_spill`, `repair_fire`, `get_dairy_status` | Yes |

`get_dairy_status` is the best pre-sale read: tank temperature, cooler state, required capacity, `holdsTarget`, dump share, milk hold, antibiotic screen, milking counts, SCC, mastitis, withdrawal and parlor qualification, each with an enabling tool (`animal-care.ts#manage_dairy`).

## What works

- The agent can see the two inputs to component pricing (fat, protein), the SCC raw value that drives the SCC adjustment, the tank temperature that drives the dump share, and the hold state that can block the sale.
- Warm-tank alerts and `get_dairy_status` name concrete next actions (`cool_tank`, `service_cooler`, `treat_mastitis`, `milk_screen`).
- `milk_test` is a real read-only lab-style surface (`observability.ts#milkTest`) that publishes per-cow SCC/milk and the tank aggregate.

## What is broken or missing for an AI agent

1. **No pre-sale grade or net-price quote.** Grade is first computed inside `collectLivestock` and is never published by observation. A text-only agent cannot answer "what is this tank worth" before committing the milking or the sale. See finding F-14.
2. **SCC is raw, not tiered.** The three thresholds the engine actually uses (`MILK_SCC_THRESHOLDS` 200/250/400) are never labelled in the observation, so an agent must know them out of band.
3. **Per-herd tank rows are mislabelled.** `observe.ts` builds `quality.dairyTanks` with one row per herd but writes `bulkTank.tankTempC` (the head-weighted farm aggregate) into every row; `parlourCrew[].tankTempC` does the same. An agent cannot tell which herd's tank is warm. See F-05.
4. **Component test stamps are dead seams.** `herd.componentTestYearIndex/Day` are read by observation and validated by invariants, but no engine path writes them (only `deriveMilkComponents` writes the component values). See F-15.

## Fixes

- Publish a per-lot/per-herd `milkQuote` in observation (`fatPct`, `proteinPct`, `scc`, `sccTier`, `grade`, `netMultiplier`, `dumpShare`, `spoilageShare`) using the same `milkSettlementMultiplier` the sale uses, marked `persisted-settlement-input`.
- Report each herd's own `tankTempC` in its row; keep the aggregate only at the bulk-tank level.
- Label SCC bands from `MILK_SCC_THRESHOLDS` instead of making the agent memorise them.
- Either wire a component-test action that writes `componentTestYearIndex/Day`, or delete those fields and the observation keys that read them.
