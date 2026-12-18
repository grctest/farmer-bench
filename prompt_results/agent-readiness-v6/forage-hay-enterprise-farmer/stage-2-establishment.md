# Stage 2 — Establishment

**Persona/evidence header:** seed `'1'` (not dispatched), ruleset `realism_v1`, opening `standard`, horizon 365 days / 1,460 ticks. Evidence: `source-verified` unless marked `committed-artifact`. Runtime behavior was **not re-probed**.

**Stage verdict: Partially functional.** The ordering/planting tools are properly exposed (hand-written schemas) and reach real catalog/stand state, and the actual `FORAGE_CROPS` set is small and honest (`alfalfa`, `cover_mix` only). The stage is dragged below "fully functional" because the downstream `manage_forage` schema cannot carry the crop/field arguments an agent needs to schedule the mow, and because the silage product advertised by the forage sale path cannot be minted by the bale loop.

## Gate summary

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Pass for `order_input`/`plant_field` (explicit `inputSchema`), **Fail** for downstream `manage_forage` | `inputs.ts:164` `inputActionSchema('order_input')`; `field-work.ts:298-302` `schemaWithExtraArgs('plant_field',...)`; `registry.ts#mutationToolArgKeys:391-413` for `manage_forage` |
| Reachable | Pass | Catalog seed rows exist (`seed-alfalfa`, `seed-cover_mix`); planting requires inventory seed and binds machine/operator or queues with `buy_input`/`order_input` recovery (`field-work.ts:295-296`) |
| Executed | Pass (static) | `order_input` looks up catalog product/supplier/variety and prices it (`inputs.ts:167-219`); `plant_field` creates a planting work order (`field-work.ts:303+`) |
| Effective | Pass (static) | Stand establishment settles through `applyPlantCompletion`, which stamps population/quality; forage yield later reads `forageStandYieldFraction(stand)` (`forage.ts:126-137`) |
| Observable / recoverable | Pass | `NEEDS_INPUT_DELIVERY` rejection with `dueDay`/`etaTick` (`inputs.ts:162-163`); work-order queue with enabling tools |
| Settled / durable | Pass (static) | Catalog-priced cash debit, inventory seed consumption, persisted stand |
| Repeatable / economical | Partial | One forage cut per field per crop-year (`forage.ts:445-453`, `forageFieldCutThisYear:345-361`); no second paid harvest of the same stand |

## Evidence matrix

| Tool/action | Schema & registration | Availability predicate | Handler | Engine mutation | Scheduler/Night caller | Persisted state & invariants | Observation/alert | Ledger/NAV | Source symbol | Class |
|---|---|---|---|---|---|---|---|---|---|---|
| `order_input product=seed-alfalfa quantity=<lb>` | `inputsToolEntries` order 51, domain `inputs`, phase `M/A/E`, explicit `inputActionSchema` | catalog product + supplier lookup; unknown → `UNKNOWN_ID` | `inputs.ts#invoke:165-...` | cash debit, payable/in-transit input, `dueDay`/`etaTick` | morning delivery tick | `state.inventory` after delivery | `NEEDS_INPUT_DELIVERY` on early plant | catalog base 520 c/lb, 17.5 lb/ac reference | `src/farmbench/tools/registry/inputs.ts#inputsToolEntries` | `source-verified` + `committed-artifact` (catalog) |
| `plant_field` | order 11, `field_work`, phase `'*'`, explicit `schemaWithExtraArgs` | seed in inventory, machine/operator auto-bind or queue; perennial block / carryover / untrafficable gates | `field-work.ts#fieldWorkToolEntries:303+` | planting work order → stand | `runScheduler` → `applyFieldOperationCompletion` → `applyPlantCompletion` | `field.cropStand` with population/quality | work-order status, capacity hints | catalog-priced seed, machine hours | `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries` | `source-verified` |
| `FORAGE_CROPS` eligibility | read by `manage_forage#status` bands and `isForageCropId` | only `alfalfa`, `cover_mix`; `isForageCropId` uses `Object.hasOwn` | `forage.ts#isForageCropId:102-104` | n/a | n/a | `FORAGE_CROP_IDS` in `assertForageState` (`invariants-extra.ts:1012`) | `bands.crops` in status | n/a | `src/farmbench/engine/forage.ts#FORAGE_CROPS` | `source-verified` |

## Complete trace

`FORAGE_CROPS` publishes exactly two plantable ids: `alfalfa` (catalog handling profile: 15–18% safe band, 20–30% cut band, base quality 92, 6,000 kg/ha) and `cover_mix` (70 quality, 4,000 kg/ha, provisional bands). `forageSourceMatches` (`forage.ts:115-124`) accepts an alfalfa stand only for `cropId='alfalfa'` and a cover-mix stand from `{cover_mix, clover, vetch, cereal_rye}` for the non-alfalfa id. **Any other forage id — including `corn_silage` — is rejected by `isForageCropId`** (`forage.ts:102-104`), which is why the silage branch in `baleForage` is dead (finding F23-09). The catalog corroborates: `seed-alfalfa` (520 c/lb, 17.5 lb/ac) and `seed-cover_mix` (95 c/lb) exist, and `alfalfa`/`cover_mix` are plantable crop ids (`catalog/data/crops/alfalfa.json`, `cover_mix.json`) — `committed-artifact`.

`order_input` is catalog-authoritative: it resolves `product` (aliases `productId`/`item`), `quantity` (alias `qty`), optional supplier and variety, prices from the catalog product row and reports `dueDay`/`etaTick` for next-morning delivery (`inputs.ts:162-219`). Planting before delivery is a `NEEDS_INPUT_DELIVERY` rejection, not a silent no-op (README-level behavior documented in `lat.md/tool-catalog.md:82`). `plant_field` then creates a work order that binds exactly the named machine/operator or auto-binds a free capable pair, otherwise queues with actionable enabling tools (`field-work.ts:295-302`).

Stand quality/population are stamped by `applyPlantCompletion`; `beginForageCut` later computes `cutYieldKgHa = profile.yieldKgHa * forageStandYieldFraction(stand)` where the fraction is `min(1, gddAccrued/gddTarget) * clamp(plantingFitness, 0, 1)` (`forage.ts:126-137, 504-507`), so a poorly established stand yields less hay rather than being freely cut at nameplate yield. `forageFieldCutThisYear` and the `lastForageCutYearIndex` guard (`forage.ts:345-361, 445-453`) prevent a second paid cut of the same stand in one crop-year.

## Recovery / next enabling tool

A missing seed lot is recoverable through `buy_input`/`order_input`; an unbound work order through `activate_work_order` or the auto-bind path. No hidden state: all prerequisites appear in rejection codes.

## Regression scenarios

- **Positive:** order `seed-alfalfa` (520 c/lb), wait for `dueDay`, `plant_field` on `F-001`, complete the order; a subsequent `manage_forage action=schedule operation=mow_forage cropId=alfalfa` passes `forageCutBlockReason`.
- **Negative:** `cropId='corn_silage'` → `UNKNOWN_PRODUCT` from `isForageCropId`; a field with `lastForageCutYearIndex === clock.yearIndex` → `NO_FORAGE_STAND` with no windrow minted.
