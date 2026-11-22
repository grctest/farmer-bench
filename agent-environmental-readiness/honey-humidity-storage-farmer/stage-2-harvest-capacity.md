# Stage 2 — Harvest capacity

**Question:** is extraction capacity real — does `harvestCapacity`, `HONEY_EXTRACTION_KG_PER_WORKER_DAY`, and the `extraction`/`extraction_plan` action actually gate the honey put into storage?

**Answer:** yes, mostly. `harvestCapacity` is a live gate on harvested kilograms, `extractionLabour` books a real labour cost, and harvest mints a graded inventory lot with a balanced ledger posting. The constant `HONEY_EXTRACTION_KG_PER_WORKER_DAY` prices labour rather than gating volume, and `CAPACITY_EXCEEDED` still harvests the capped partial amount.

## What works

- `manage_bees action=harvest` routes to `harvestApiaryHoney` (`src/farmbench/tools/livestock/registry-livestock-bees.ts#manageBees:92`, implementation `src/farmbench/tools/livestock/registry-apiary-harvest.ts#harvestApiaryHoney:24-315`). It requires `state.clock.phase === 'evening'` (`:30-36`) and a catalog product `honey_extracted` priced in `lb` (`:68-81`), so it is phase-gated and catalog-backed, not a no-op.
- The capacity gate is live. `harvestCapacity` (`src/farmbench/engine/apiary-quality.ts#harvestCapacity:477-509`) returns `harvestableKg = min(honeyKg, extractionCapacityKg, storageCapacityKg)`. `harvestApiaryHoney` supplies booked capacity from `state.apiarySeams` plus `DEFAULT_EXTRACTION_CAPACITY_KG = 200` and `DEFAULT_STORAGE_CAPACITY_KG = 500` per unbooked colony (`:90-122`). `quantityLb = floor(harvestableKg × 2.2046…)` (`:124`), so unharvested honey stays in the supers (`unharvestedKg` in `:301`). [[lat.md/enterprise-economics#Enterprise economics#Apiary quality]]
- Booking more capacity is a real, priced action: `manageApiaryUpkeep action=stand_upkeep` (`src/farmbench/tools/livestock/registry-apiary-upkeep.ts#manageApiaryUpkeep:312-431`) charges `2500 + 20×extraExtractionKg + 20×extraStorageKg` cents (`:350-358`) and writes `extractionCapacityKg`/`storageCapacityKg` onto the apiary seam (`:384-391`). A fee receipt is returned (`:418-429`).
- Labour is real. `extractionLabour` (`apiary-quality.ts:92-114`) uses `HONEY_EXTRACTION_KG_PER_WORKER_DAY = 200` (`apiary-quality.ts:12`) to compute `workerHours = ceil(honeyKg/200 × 8 + 0.5)`; `harvestApiaryHoney` checks cash, posts `labor`/`cash` entries (`:142-153,249-250`), and reports `extractionLabourHours`/`extractionLabourCents` (`:296-297`).
- `manage_bees action=extraction`/`extraction_plan` (`registry-livestock-bees-actions.ts#manageBeesExtraction:1145-1225`) is also real when given `quantityKg`: it books labour to the ledger and removes honey from colonies (`:1182-1215`). Without `quantityKg` it is explicitly `advisory only` (`:1164-1173`).
- Settlement is genuine: harvest adds an inventory lot with `grade`, `quantity` (lb), and `valueCents` (`:257-267`), reduces each colony's `honeyKg` by the harvest fraction (`:182-205`), posts a balanced `inventory`/`livestock_sales` entry (`:238-252`), updates `finance.cashCents` from the ledger (`:269-272`), and records a chain-of-custody row (`:253-281,221-235`). [[lat.md/compliance-trade#Compliance and trade integrity#Chain audit and verification]]

## What is broken or missing for an AI agent

- **The throughput constant does not gate volume.** `HONEY_EXTRACTION_KG_PER_WORKER_DAY` is used only inside `extractionLabour` (`apiary-quality.ts:107`); there is no worker-day cap in `harvestCapacity` (`:477-509`) or in `harvestApiaryHoney`. A one-person apiary can clear 200 kg, 2,000 kg, or more as long as *booked/default* capacity allows; labour cost scales linearly but never forbids the work.
- **`CAPACITY_EXCEEDED` is a partial-success status, not a stop.** `harvestApiaryHoney` returns code `CAPACITY_EXCEEDED` when either gate binds (`:284-287`) but still mints the capped lot and posts the ledger. An agent reading only the code may miss that honey was harvested.
- **`HONEY_EXTRACTION_KG_PER_WORKER_DAY` is not exposed anywhere on the tool surface** — grep shows no caller outside `apiary-quality.ts:12,107`. Section 4's "is extraction capacity real?" answer is: real via `harvestCapacity`, not via the throughput constant.
- **Capacity booking keys are not provider-facing.** `extraExtractionKg` / `extraStorageKg` are not in `COMMON_TOOL_ARG_KEYS` (`src/farmbench/tools/input-schema-fallbacks.ts:115-233`), so a native tool-calling agent cannot book capacity through `manage_bees` despite the handler supporting it. [[lat.md/tool-domains#Tool domains#Schema fallbacks]]
- `manageBeesExtraction` and `harvestApiaryHoney` are two separate honey-removal paths. Only the latter mints a saleable lot; the former just books labour and zeroes colony honey. An agent that uses `extraction` to "harvest" will have paid labour and lost the honey without creating inventory.

## How to fix

1. Either delete `extraction`/`extraction_plan` as a redundant path or make it call `harvestApiaryHoney` so both paths mint a lot; at minimum return `enablingTool: 'manage_bees'` with `action:'harvest'` from `manageBeesExtraction` when it detects honey on colonies.
2. Apply `HONEY_EXTRACTION_KG_PER_WORKER_DAY` as a hard cap in `harvestCapacity` using crew from `crewSize`, so capacity genuinely binds on labour as well as line/store.
3. Return `harvestedKg` alongside `code: 'PARTIAL'` (or keep `CAPACITY_EXCEEDED` but include `lotsMinted`) in `harvestApiaryHoney:284-302` so the agent can tell that a real lot was created.
4. Add `extraExtractionKg`/`extraStorageKg` to `COMMON_TOOL_ARG_KEYS` and regenerate the fallback JSON.

## Evidence

Source-verified: `apiary-quality.ts:12,15,18,92-114,477-509`; `registry-apiary-harvest.ts:24-315`; `registry-livestock-bees-actions.ts:1145-1225`; `registry-apiary-upkeep.ts:312-431`; `registry-livestock-bees.ts:92`; `input-schema-fallbacks.ts:115-233`. Runtime probe unavailable (environment EIO) — see folder README.
