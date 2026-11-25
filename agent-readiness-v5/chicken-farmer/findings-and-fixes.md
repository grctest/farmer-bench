# Findings and fixes — chicken farmer (v5)

## Method and evidence labels

- **Source-verified** means the current handler/registration/state path was read directly.
- **Runtime-probed** means the behavior was executed on fixed seed `1` through `createRun` → `createSession` → `invokeTool` with `advance_one_day`/`end_phase`.
- Full-year results are reported only for completed 1,460-tick runs. No live model provider was used.
- The temporary runtime source was SHA-256 matched against the workspace for all 27 cited modules.
- Severity: **Critical** = money mint, double disposal, or equivalent core integrity failure; **High** = blocks a correct poultry year or corrupts production/economics/safety; **Medium** = material but survivable gap; **Low** = contract/usability drift.
- Status: **NEW** = first identified in v5; **REGRESSED** = re-broken by post-v4 remediation; **still-open** = prior finding remains; **FIXED/PARTIAL** are used in the prior-finding table.

## Severity totals

| Severity | Count |
|---|---:|
| Critical | 3 |
| High | 12 |
| Medium | 5 |
| Low | 1 |
| **Total** | **21** |

---

## Critical

### CF-22 — NEW — `collect_eggs` mints eggs independent of production state

**Evidence.** `performSpeciesChore` adds `round(head * 0.08) * 12` product units (`src/farmbench/engine/species-husbandry.ts:196-207`). The only species gate is the broad `poultry` detail kind (`:169-172`); there is no laying-batch, light, feed, molt, or withdrawal check. **Runtime-probed:** ten broilers with zero product units gained 12 eggs. In the layer year, the chore added 17,460 eggs beyond normal production and cost 254,800¢, improving profit by 209,218¢ while the year remained unprofitable.

**Impact.** A correct agent can manufacture saleable inventory for 700¢/day and collect roughly 1,600¢/day of egg revenue on the opening flock. The lifecycle, feed, pullet-rearing, and photoperiod economics become optional.

**Exact fix.** In `performSpeciesChore`, remove the `productUnits` mutation. Make `collect_eggs` a care/observation stamp that calls the existing `collectLivestock` path, or split care recording from inventory collection in the tool handler. Require `speciesId === 'layer'`, an active laying batch, and no withdrawal hold. Add tests that broilers and rearing/molting flocks create zero eggs and that collection never exceeds accrued units.

### CF-23 — NEW — `husbandry_task feed` creates feed value without inventory or cash

**Evidence.** `creditCareReserves` adds feed quantity and `feedReserveValueCents` at 30¢/kg (`src/farmbench/engine/care.ts:374-417`). `husbandry_task` invokes it for feed/water (`src/farmbench/tools/registry/animal-care.ts:270-281`) without consuming a lot or posting a ledger entry. **Runtime-probed:** one feed task on 60 layers increased NAV by 198¢; cash and the inventory ledger balance were unchanged.

**Impact.** The agent can bypass `order_input` and `manage_livestock feed`, avoid feed expense, and create an asset out of nothing. The later feed-consumption posting credits inventory even though no inventory was debited.

**Exact fix.** Remove reserve creation from generic husbandry care. Require feed tasks to name a real `inventoryLotId` and route through `feedLivestock`, or post a balanced inventory/feed entry and decrement the lot. Add ledger and NAV tests proving no free feed value.

### CF-24 — NEW — scheduled spent-hen sale removes already processed live birds

**Evidence.** `process_livestock` consumes head first. `sellLivestockProduct` later treats head-denominated inventory as live animals and, when `schedulePickup` is true, removes that many animals again (`src/farmbench/tools/livestock/registry-livestock-sales.ts:794-840`). It also fails to reduce `valueCents` on that removal. **Runtime-probed:** process 10 of 60 layers → 50 head; spot-sell 10 spent hens → 50 head; scheduled-sell the same lot → 40 head with 40,000¢ herd value retained.

**Impact.** One processed bird can be sold twice, corrupting head count, welfare, future production, and NAV.

**Exact fix.** Stamp processed lots with `headAlreadyRemoved:true` and `sourceHerdId`; skip live-head removal for those lots. For any retained direct live-head sale, use the shared head/value removal helper. Add a process→scheduled-sale regression asserting unchanged live head.

---

## High

### CF-25 — NEW — partial `send_to_processing` leaves herd value unchanged

**Evidence.** `src/farmbench/tools/registry/markets.ts:1127-1133` reduces `head` but spreads `...herd` without reducing `valueCents`. **Runtime-probed:** 10 broilers worth 4,000¢; send 5 → 5 head still worth 4,000¢ plus an 890¢ receivable.

**Impact.** NAV double-counts processed animals and overstates the remaining flock.

**Exact fix.** Reuse a shared proportional value-removal helper, as `process_livestock` does through `removeHead`, and update poultry batch counts at the same time. Add a 10→5 value test.

### CF-26 — NEW — processed meat/hen lots are untraceable and can be permanently rejected

**Evidence.** `process_livestock` mints a bare lot (`src/farmbench/tools/registry/animal-care.ts:943-975`). `traceabilityComplete` requires origin data (`src/farmbench/engine/food-safety.ts:182-203`), and untraceable lots have a 20% foreign-matter rejection (`:91-174`). **Runtime-probed:** the first seed-1 `meat-chicken` lot returned `RESIDUE_REJECTED`, `FOREIGN_MATTER`, 30,000¢ fine, and `UNTRACEABLE`. The lot-stable draw cannot be repaired by retrying.

**Impact.** A correct process-and-sell strategy can lose product and cash through no fault of its own.

**Exact fix.** Add `origin` / `processedFromLotId` / source-herd provenance to processed lots and carry treatment/withdrawal holds. Add a deterministic seed-1 processed-meat sale test.

### CF-27 — NEW — on-farm processing bypasses dressing yield, labor, and processor capacity

**Evidence.** `livestockProductLotAmounts` values full live weight at the meat price (`src/farmbench/engine/animal-enterprises.ts:85-99`). `send_to_processing` applies 72% dressing (`src/farmbench/tools/registry/markets.ts:1037-1041`). `process_livestock` charges no processing labor, capacity, or fee. At 3.5 kg, one broiler is worth about 1,003¢ through processing versus 719¢ through the processor.

**Impact.** Fixing traceability alone would create a profitable arbitrage that bypasses the advertised processor slot model.

**Exact fix.** Apply the same dressing yield and a priced, capacity-bounded processing operation to broiler lots, or route broiler processing exclusively through `send_to_processing`. Add parity tests for both channels.

### CF-28 — NEW — only the first laying batch produces; batch head counts are never reconciled

**Evidence.** `layerProductionFactor` uses `.find` for one laying batch (`src/farmbench/engine/poultry.ts:407-413`); the tick uses only that `layingHead` (`src/farmbench/engine/livestock-tick-helpers.ts:531-539`). Purchase, mortality, cull, and processing do not update batch `birdCount`. **Runtime-probed:** a 60-head seeded batch plus an 83-head placed batch produced output consistent with only the 60-head batch.

**Impact.** New pullets and purchased layers can consume feed without producing eggs; molt state on one batch suppresses or misprices the whole flock.

**Exact fix.** Sum all laying batches, cap once by live head, and centralize reconciliation on every head mutation. Add two-batch and buy-more-layer tests.

### CF-29 — NEW — exact care rations trigger floating-point starvation

**Evidence.** `updateLivestock` uses strict `<` comparisons (`src/farmbench/engine/livestock.ts:239-240`). `husbandry_task` credits exactly 6.6 kg/day for 60 layers; repeated 1.65 kg consumption leaves a tiny residue. **Runtime-probed:** health fell from 100 to 96.46 on day one and the flock declined to zero over the year; a 7 kg inventory feed avoided the false shortfall.

**Impact.** The advertised generic care path kills a correctly cared-for flock and makes input feeding unintentionally superior.

**Exact fix.** Add a small epsilon to sufficiency/starvation checks, clamp near-zero reserves, and quantize consumption. Add a four-tick exact-ration test.

### CF-30 — NEW — mortality leaves zero-head and depleted herds at full book value

**Evidence.** `updateLivestock` returns a new `head` but never changes `valueCents` (`src/farmbench/engine/livestock.ts:291-303`). `assertLivestock` does not tie value to head (`src/farmbench/engine/state/invariants-livestock.ts:262-279`). **Runtime-probed:** the free-care flock ended at zero head with `valueCents:48000`.

**Impact.** Dead birds remain assets in NAV, and per-head value inflates as head falls.

**Exact fix.** Write down livestock value proportionally on every mortality path, force zero-head value to zero, and add an invariant that a herd with no live head cannot retain positive livestock value.

### CF-31 — NEW — species Night pass and brooder seam are unwired

**Evidence.** `advanceSpeciesChoresNight` exists (`src/farmbench/engine/species-husbandry.ts:329-403`) but is absent from `runNightDomainPasses` (`src/farmbench/engine/labor-system.ts:541-564`). Species chores write `speciesDetail.brooderTempC` (`species-husbandry.ts:182-188`); live discipline reads `herd.brooderTempC` (`src/farmbench/engine/livestock-husbandry.ts:285-296`). **Runtime-probed:** litter condition 80 remained 80 after 15 dispatcher days. W4 tests call the helper directly and miss the integration gap.

**Impact.** Litter decay, brooder expiry/penalties, and missed-chore notices do not occur in a real run.

**Exact fix.** Call `advanceSpeciesChoresNight` from the shared Night pass and unify the brooder-temperature seam. Add a dispatcher-level multi-day test.

### CF-32 — NEW — placed chicks inherit the wrong age and weight

**Evidence.** `placeChicks` does not initialize `daysSinceBirth` or `avgWeightKg` (`src/farmbench/engine/poultry.ts:298-312`). The seed broiler grows during incubation, and the aggregate herd weight is reused after placement. **Runtime-probed:** a seed bird reached 1.87 kg before 473 chicks were placed; the new herd started at 1.87 kg. Hatchery chicks also have no `daysSinceBirth`, so phase checks never run.

**Impact.** Broiler growth, phase feeding, mortality, and market readiness are biologically wrong; pullet brooder timing is similarly disconnected.

**Exact fix.** Track age/weight per batch or split placed chicks into a new herd. Initialize at hatch/placement and prevent pre-hatch growth from carrying into chicks.

### CF-33 — NEW — processing the whole herd makes its final product unsellable

**Evidence.** `sell_product` is livestock-domain gated (`src/farmbench/tools/registry.ts:467-477,495-497`), while `process_livestock` removes the herd when all head is processed. **Runtime-probed:** process 60/60 layers, then sell 60 spent hens → `PHASE_NOT_ALLOWED`.

**Impact.** The natural process→sell sequence dead-ends unless the agent retains a sacrificial bird or switches channels.

**Exact fix.** Gate product sale on matching saleable inventory and provenance, not on a live herd. Preserve source-herd gate data on the lot.

### CF-34 — NEW — eggs laid during withdrawal can be sold after the clock clears

**Evidence.** `collectLivestock` applies withdrawal only to milk (`src/farmbench/tools/livestock/registry-livestock.ts:687-703`). Sale checks current herd withdrawal (`registry-livestock-sales.ts:361-373`), not lot collection time. No egg hold is stored.

**Impact.** Treated-layer eggs can accumulate and be sold later as if clean.

**Exact fix.** Block or dump egg collection during withdrawal; stamp egg lots with a hold derived from source treatment and enforce it at sale after the herd clock clears.

### CF-35 — REGRESSED — movement certificate path is under-discovered and the cheat-sheet names a nonexistent tool

**Evidence.** Purchases append movement records but no certificate (`src/farmbench/tools/livestock/registry-livestock-sales.ts:1166-1189`); the sale gate requires one (`src/farmbench/engine/livestock-sale-gate.ts:178-186`). The prompt cheat-sheet advertises `log_herd_movement` (`src/farmbench/providers/prompt.ts:131-137,206`), but no such tool is registered. **Runtime-probed:** `UNKNOWN_TOOL`; `manage_livestock action:'movement'` succeeds.

**Impact.** A text-only agent following the prompt cannot complete the required paperwork and bought flocks remain unsellable.

**Exact fix.** Register the alias or change the cheat-sheet and schema test to the real `manage_livestock` action. Return an enabling hint from purchase and from `CERTIFICATE_REQUIRED`.

### CF-36 — still-open (CF-15) — no profitable seed-1 poultry-only year

**Evidence.** Completed runtime years: layers −2,824,146¢; layers plus species chore −2,614,928¢; generic care −2,829,597¢; four broiler processor cycles −3,376,300¢. All ended at tick 1,460 with no harness errors. The whole-farm scripted reference is not a poultry-only control.

**Impact.** The persona's stated profit goal is not met on the tested fixed seed, and current integrity defects make the economics unreliable.

**Exact fix.** Add a sanctioned poultry-only driver/reference, calibrate fixed-cost allocation and poultry unit economics, and re-run after integrity fixes. Do not alter scoring to force profit.

---

## Medium

### CF-37 — NEW — ration completeness is caller-attested rather than inventory-backed

**Evidence.** `feedLivestock` validates component names against the catalog but does not require or consume the named lots (`src/farmbench/tools/livestock/registry-livestock.ts:340-375`). **Runtime-probed:** 5 kg of starter plus a three-SKU `components` list returned `rationComplete:true` with no grower/finisher inventory.

**Fix.** Derive completeness from actual consumed lots/quantities and require phase stock. Add a starter-only negative test.

### CF-38 — NEW — parasite drench bypasses treatment species rules

**Evidence.** `handleParasiteActions.drench` defaults to `wormer` and records treatment without the shared species gate (`src/farmbench/tools/livestock/registry-livestock-parasites.ts:103-182`), although `wormer` excludes poultry (`src/farmbench/engine/livestock-husbandry.ts:684-690`). **Runtime-probed:** layer drench returned `RESISTANCE_RISK`; the same product through `treat` returned `PRODUCT_SPECIES_MISMATCH`.

**Fix.** Route both drench paths through `assessTreatmentPrecision` or one shared species rule and publish a poultry-appropriate option.

### CF-39 — NEW — housing guide economics are mostly dead

**Evidence.** `HOUSING_GUIDE_MATRIX` publishes feed, egg-premium, disease, predation, and daily-cost fields (`src/farmbench/engine/housing.ts:168-265`), but live code consumes only welfare/default facility fields. `create_housing` is free (`src/farmbench/tools/registry/housing.ts:121-203`).

**Fix.** Apply the matrix in the livestock tick, sale pricing, and Night finance, or explicitly mark it advisory and stop presenting it as executable economics. Add range-vs-confinement price/cost tests.

### CF-40 — NEW — lifecycle alerts and status are not fully actionable

**Evidence.** Place/light/shell alerts omit `enablingTool` (`src/farmbench/engine/poultry.ts:509-548`); `HATCH_COMPLETE` has no notice mapping (`src/farmbench/engine/observe-alerts.ts:1407-1436`). `HerdObservation` omits `poultryCycle` (`src/farmbench/engine/observe.ts:193-262`). **Runtime-probed:** high-severity place alert had no enabling tool.

**Fix.** Add standardized enabling tools and a compact cycle projection; include unregistered eligible flocks in status.

### CF-41 — NEW — raw-meat collection and direct chick purchase are dead paths

**Evidence.** `RAW_MEAT_COLLECT_PRODUCTS` has no writer (`src/farmbench/tools/livestock/registry-livestock.ts:214-223`); runtime collection returned `INSUFFICIENT_INVENTORY`. `hatchery-chick` has no source consumer (`src/farmbench/catalog/data/products/livestock.json:37-50`).

**Fix.** Wire both paths with correct age/weight/provenance, or remove them and narrow the advertised surface.

---

## Low

### CF-42 — NEW — `manage_poultry` schema does not enumerate actions and exposes 417 keys

**Evidence.** The tool has no hand-written schema (`src/farmbench/tools/registry/poultry.ts:23-33`); fallback generation merges common keys (`src/farmbench/tools/registry.ts:239-252`) and types `action` as a plain string.

**Fix.** Add a closed action enum and per-action required fields; stop merging unrelated common keys into typed tools.

---

## Prior-finding status table

| Prior ID | v4 status | v5 status | Current evidence |
|---|---|---|---|
| CF-1 | FIXED | FIXED | Runtime schema exposes real poultry arguments; CF-42 is a separate schema-quality issue |
| CF-2 | FIXED | FIXED | Owner-only seed-1 hatch resolved at Night |
| CF-3 | FIXED | FIXED | Per-head processor payout works; CF-25 is a separate herd-value bug |
| CF-4 | FIXED | FIXED | Runtime withdrawal blocked sale, processing, and lot processing for 48 ticks |
| CF-5 | FIXED | PARTIAL | Normal collect allowlist holds, but CF-22 mints eggs through species chore |
| CF-6 | FIXED | PARTIAL | Processed lots exist, but CF-26/CF-27/CF-33 break the full chain |
| CF-7 | FIXED | FIXED | Genetics-cap regressions pass |
| CF-8 | FIXED | FIXED | Unique-notice regressions pass |
| CF-9 | FIXED | FIXED | Stored egg pool no longer decays; output is monotonic |
| CF-10 | FIXED | FIXED | Rearing batch produced zero eggs before lay |
| CF-11 | FIXED with residual | PARTIAL | Capacity gate and placement hint work; default headroom is null and housing economics are dead (CF-39) |
| CF-12 | FIXED with residual | PARTIAL | Poultry lever/alerts exist; enabling-tool and cycle-view gaps remain (CF-40) |
| CF-13 | FIXED | FIXED | Live broiler FCR 1.8 and 3.5 kg cap observed; CF-32 is a separate cohort bug |
| CF-14 | FIXED | FIXED | Cheat-sheet now lists poultry/processing keys; CF-35 is a new bad tool name |
| CF-15 | PARTIAL | still-open | Truthful flags remain, but all completed seed-1 poultry-only strategies lost money |
| CF-16 | FIXED | FIXED | Processor route booked and settled receivables |
| CF-17 | FIXED | FIXED | Shell-quality multiplier reaches egg cash |
| CF-18 | still-open | FIXED | W4 seeded a mature laying batch; runtime confirmed immediate production |
| CF-19 | still-open | FIXED | `dailyMortality` is now called by `settleMortality` (`livestock-tick-helpers.ts:416-424`) |
| CF-20 | still-open | FIXED | `CORE_TOOL_ARGUMENTS` includes poultry and sale keys (`prompt.ts:122-126`) |
| CF-21 | still-open | FIXED | Current `lat.md` prose and prompt use the shipped lifecycle/tool names |

## Recommended fix order

1. **Stop money creation and double disposal:** CF-22, CF-23, CF-24.
2. **Repair value/provenance:** CF-25, CF-26, CF-30, CF-33.
3. **Repair production/care truth:** CF-28, CF-29, CF-31, CF-32, CF-34, CF-37.
4. **Repair sale economics and acquisition:** CF-27, CF-35, CF-38, CF-39.
5. **Close discoverability/dead paths:** CF-40, CF-41, CF-42.
6. **Re-measure economics:** CF-36 after the above fixes.

## Bottom line

The v4 registration blackout is fixed, but the narrow chicken persona is **not fully functional**. It is operable enough to complete a year, yet current code can mint eggs/feed, double-remove birds, retain dead inventory value, reject its own processed lots, bypass withdrawal safety, and produce only losses on the completed seed-1 strategies.
