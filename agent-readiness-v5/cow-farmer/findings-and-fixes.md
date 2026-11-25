# Findings and fixes — cow farmer (v5)

Severity-ranked, actionable findings from the current tree. Historical v4/v3 material was consulted only after current findings were formed. Status values: **FIXED**, **PARTIAL**, **still-open**, **NEW**, **REGRESSED**.

**Open count:** 1 Critical, 11 High, 9 Medium, 3 Low.

Evidence labels: **runtime-probed** = executed through the public dispatcher on seed 1; **source-verified** = traced but not executed; **arithmetic-only** = computed from current pure helpers.

---

## Critical

### C1 — NEW — Default dairy cooler cannot hold temperature in summer

**Impact.** The dairy branch cannot reliably preserve milk through a normal warm season. This directly blocks a profitable 365-day dairy persona.

**Evidence.**

- `src/farmbench/engine/dairy-operations.ts:106` computes passive gain as `(ambient − current) × 0.12`, capped at 4 C/tick.
- `src/farmbench/engine/dairy-operations.ts:157` sets default/service removal to 1.5 C/tick.
- At 35 C ambient and a 3 C tank, gain is 3.84 and removal is 1.5: net +2.34 C/tick. Once the tank is warm, the equilibrium is above the 4 C safety gate.
- `src/farmbench/tools/registry/animal-care.ts:1331` restores the same 1.5 capacity on service; `src/farmbench/tools/registry/animal-care.ts:1300` only resets temperature temporarily.
- No public tool installs a larger `cooler.capacityCPerTick`; buying `bulk_tank` does not modify the herd cooler.
- `tests/unit/engine/w6-livestock-environment.test.ts:53` explicitly expects the default cooler to warm above 4 C at 35 C ambient and uses `coolerCapacityCPerTick: 4.1` to hold 3 C.
- **Runtime-probed:** six-cow seed-1 year reached tick 1460 with only 40 successful collections, 20,595 lb sold, 744,877 cents milk revenue and −5,711,902 cents NAV profit. Warm-tank failures/dumps recurred in two long periods. No harness errors occurred.

**Exact fix.**

- In `src/farmbench/engine/dairy-operations.ts#coolerForHerd`, make nominal capacity at least the maximum passive gain plus recovery margin, or require an installed rated cooler.
- In `src/farmbench/tools/registry/machinery.ts#buy_machine`, when `equipmentId === 'bulk_tank'`, install/upgrade the linked dairy herd's cooler capacity and record the asset.
- In `src/farmbench/tools/registry/animal-care.ts#manage_dairy`, service the installed rated capacity rather than a fixed 1.5.
- In `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick`, gate active cooling on power availability.
- Add a seed-1 full-year dairy regression asserting saleable milk continues through >=35 C weather and that `service_cooler` restores the rated capacity.

---

## High

### H1 — NEW — No lactating-dairy acquisition class; ordinary open-cow route leaves too little milk

**Impact.** A dairy-only agent cannot buy the production state required for a normal full-lactation start. The ordinary open-cow route leaves about 81 days of milk; a near-term bred purchase is only an implicit workaround.

**Evidence.** `buyLivestock` creates a new herd without `lactationDay`, SCC, mastitis or milk (`src/farmbench/tools/livestock/registry-livestock-sales.ts:1208`). `adult:true` only sets age. A day-1 breed calves around day 284. `bred:true` with large `daysBred` can calf early, but there is no validated lactating-production class. **Source-verified.**

**Exact fix.** Extend `src/farmbench/tools/livestock/registry-livestock-sales.ts#buyLivestock` and `src/farmbench/tools/livestock/livestock.ts#livestockToolEntries` with validated production classes (`lactating_dairy`, `dry_dairy`, `beef_cow`, `calf`, `feedlot`), sex, lactation day, SCC and breeding state; price and validate each class from catalog data. Add a dispatcher test that buys a lactating cow, collects milk immediately, and reaches a full 305-day lactation across the intended horizon policy.

### H2 — NEW — Reproduction is one pregnancy per herd, not per female

**Impact.** Herd depth is cosmetic for breeding. Forty cows add one calf; sex, bull access and individual gestation are not modeled at aggregate level.

**Evidence.** `breedLivestock` writes one `herd.breeding` record without inspecting head/sex (`src/farmbench/tools/livestock/registry-livestock-husbandry.ts:519`). `advanceHerdGestation` adds one litter to the entire herd (`src/farmbench/engine/livestock-breeding.ts:256`). `buyLivestock` merges all same-species purchases into the first herd (`src/farmbench/tools/livestock/registry-livestock-sales.ts:1151`). Cow aggregate weight is absent from `GROWTH_SPECIES` (`src/farmbench/engine/livestock.ts:37`). **Source-verified.**

**Exact fix.** Add herd/cohort splitting and explicit sexes. In cohort/individual detail, track eligible dams, service/sire requirements, per-head gestation and births; aggregate those results into herd state. Add cow growth to the aggregate tick via `weightAtAgeKg`/feed-limited gain. Add a regression where 10 eligible cows produce 10 pregnancies/calves, not one.

### H3 — NEW — Zero-head gestation/NAV and missing discipline death records corrupt lifecycle accounting

**Impact.** Dead herds can resurrect and retain value; cold/wet carcasses disappear from waste/deadstock duties; birth records overstate newborns.

**Evidence.**

- `advanceHerdGestation` has no `head > 0` guard (`src/farmbench/engine/livestock-breeding.ts:229`). **Runtime-probed:** an unfed cow died day 16 and the zero-head herd produced a day-284 birth.
- `discipline.headLost` reduces `headAfterFox` (`src/farmbench/engine/livestock-tick.ts:561`), but death movements use only `headAfterFox - updated.head` (`src/farmbench/engine/livestock-tick.ts:1106`). **Runtime-probed:** open-shelter calving losses did not appear as deaths.
- Birth movement uses total `gestation.head` rather than `birthGain` (`src/farmbench/engine/livestock-tick.ts:1136`).
- `livestockNavLines` values a zero-head legacy herd at full `herd.valueCents` (`src/farmbench/engine/zone-observability.ts:388`). **Runtime-probed:** terminal beef head 0 still carried 150,000 cents.

**Exact fix.** Return no gestation change for empty herds; remove empty herds or zero their value at Night; make `livestockNavLines` return zero for `head <= 0`; include discipline losses in death movements; record `birthGain` as birth head; run waste/disposal after complete mortality accounting.

### H4 — still-open, escalated — MMP is unreachable and masked by an unrelated swine facility

**Impact.** The manure-compliance stage cannot be exercised by a legal cattle-only farm.

**Evidence.** Cattle caps total at most 140 AU (`src/farmbench/tools/livestock/registry-livestock-sales.ts:963`), below the 500-AU threshold (`src/farmbench/engine/manure-management.ts:11`). The opening fallback adds a 1,000-head swine CFO worth 400 AU (`src/farmbench/engine/manure-management.ts:56`). **Runtime-probed:** `get_mmp_status` returned effective 400 AU and `safo_exempt` for a cattle-only transition. `manage_manure register` writes `manureStorage`, not `compliance.manureFacilities`, and no public tool writes the latter.

**Exact fix.** Add a compliance-facility writer tied to built cattle housing/manure infrastructure and derive applicability from that plus live herd AU. Remove or scenario-scope the unrelated starter swine CFO. Add MMP applicability/fee/deadline alerts to `domainObservationAlerts`. If small cattle farms are intended to be exempt, publish the reason and exercise fees through an intended large-facility scenario rather than an unrelated phantom facility.

### H5 — PARTIAL — Alternate sale outlets bypass certificates; dairy calves bypass source-herd gates

**Impact.** The v4 processor-gate gap is fixed on `send_to_processing`, but compliance is still bypassable through other advertised outlets and dairy-origin products.

**Evidence.**

- `send_to_processing` correctly calls `livestockSaleGate` (`src/farmbench/tools/registry/markets.ts:947`).
- `manage_livestock sell`, `auction`, and `processor_delivery` do their own partial checks but never call that gate or require certificates (`src/farmbench/tools/livestock/registry-livestock.ts:1254`; `src/farmbench/tools/livestock/registry-livestock-depth.ts:225`, `:465`).
- `speciesIdsForLivestockProduct('beef-calf')` excludes `dairy_cow` (`src/farmbench/tools/livestock/registry-livestock-sales.ts:99`), although dairy cows produce it and `process_livestock` permits it (`src/farmbench/tools/registry/animal-care.ts:853`). `food-safety.ts:28` has the same omission. Processed lots lack source-herd origin.

**Exact fix.** Route every live-animal outlet through `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate`. Add `origin.herdId` to processed lots and gate that herd. Include dairy cows in beef-calf species/residue maps. Add tests for each outlet with a purchased herd and no certificate, and for a quarantined/withdrawn dairy herd selling a beef-calf lot.

### H6 — NEW — Future processor slots are not reserved; fee/transport settlement is incomplete

**Impact.** Processor capacity is only a current-day counter. The same future pickup day can be overbooked, and the primary processor path underprices friction.

**Evidence.** `send_to_processing` reads/writes `processorDeliveryUsage` under today's key (`src/farmbench/tools/registry/markets.ts:980`, `:1171`) while scheduling a future pickup (`:814`). The queue is rebuilt from current live herds (`src/farmbench/tools/livestock/registry-livestock-depth.ts:85`), after sold head are removed. The path uses a flat transport multiplier (`src/farmbench/tools/registry/markets.ts:1051`) and no commission/yardage; `processorTransportSettlement` has no live caller (`src/farmbench/engine/livestock-processing.ts:595`). **Source-verified.**

**Exact fix.** Persist bookings by `(yearIndex, day, processor)` independent of live herd head; reserve atomically before removing animals; expose future bookings in `get_processor_queue`. Apply engine-derived processor commission/yardage and `processorTransportSettlement` with actual transport hours/condition. Add a two-batch same-future-day overflow test.

### H7 — NEW — Carcass conversion omits dressing yield and always mints grade A

**Impact.** Feedlot profitability can be manufactured by choosing `process_livestock` instead of the processor path.

**Evidence.** `livestockProductLotAmounts` multiplies full live weight by carcass price (`src/farmbench/engine/animal-enterprises.ts:65`); `process_livestock` always writes grade `A` (`src/farmbench/tools/registry/animal-care.ts:973`). `send_to_processing` uses 62% dressing for feedlot (`src/farmbench/tools/registry/markets.ts:1029`). **Arithmetic-only:** at 650 kg, inventory conversion is 300,931 cents versus 186,577 processor cents.

**Exact fix.** Add species dressing shares to `livestockProductLotAmounts` (feedlot 0.62, swine 0.74, broiler 0.72), derive grade from weight/condition/health, and use one valuation function for inventory and processor outlets. Add parity tests for the same animal across both paths.

### H8 — NEW — Free care credit and imaginary ration components bypass feed economics

**Impact.** A cattle agent can avoid purchased feed while maintaining care and a “complete” ration.

**Evidence.** `husbandry_task feed/water` calls `creditCareReserves`, which creates physical reserve and book value without inventory/cash (`src/farmbench/tools/registry/animal-care.ts:274`; `src/farmbench/engine/care.ts:374`). `feedLivestock` accepts caller-listed `components` and checks only that IDs are known feeds, not that they were present/consumed (`src/farmbench/tools/livestock/registry-livestock.ts:340`). `mix_tmr` can overdraw duplicated lot IDs (`src/farmbench/tools/registry/inputs.ts:463`, `:517`). **Source-verified.**

**Exact fix.** Remove free reserve creation from care tasks or consume the same paid lots as `manage_livestock`. Track consumed component product IDs and quantities; evaluate ration completeness only from actual consumption. Aggregate duplicate TMR withdrawals before validation and enforce component roles.

### H9 — NEW — Generated cattle schemas are hundreds-of-key bags without required action fields

**Impact.** A native schema-driven agent cannot reliably infer the correct call shape; unrelated arguments validate, while required semantics are hidden in prose.

**Evidence.** `fallbackArgKeysFor` merges global `COMMON_TOOL_ARG_KEYS` into every generated tool (`src/farmbench/tools/input-schema-fallbacks.ts:346`, `:471`). `REQUIRED_TOOL_ARGS` omits all cattle tools (`src/farmbench/tools/registry.ts:255`). **Runtime-probed:** exported schemas for `buy_livestock`, `manage_livestock`, `run_herd_diagnostic`, `mix_tmr`, `send_to_processing`, and manure tools each exposed hundreds of properties, many unrelated.

**Exact fix.** Replace generated schemas for cattle tools with hand-written discriminated schemas: required `action`/`herdId`, action-specific required fields, closed enums and numeric bounds. Stop merging the global common-key union into task-specific tools. Add schema-parity tests that call every advertised action with only schema-required arguments.

### H10 — NEW — Forage/pasture production mints unbacked inventory, including from bare fields

**Impact.** Free feed and free inventory NAV bypass the intended forage economy.

**Evidence.** `standCanBeCut(undefined)` returns true (`src/farmbench/engine/forage.ts:54`). `baleForage` mints a hay lot/value directly (`src/farmbench/engine/forage.ts:401`, `:485`); `manage_pasture cut` does likewise (`src/farmbench/tools/registry/field-work.ts:1056`). Neither posts production cost or an inventory offset. **Source-verified.**

**Exact fix.** Require a real eligible forage stand or measured biomass; derive quantity from state rather than a fixed profile yield. Route cutting/baling through costed work orders and balanced ledger postings. Add a bare-field rejection and a cost/ledger parity test.

### H11 — NEW — Stored manure export is a zero-freight positive-cash loop

**Impact.** Manure can generate apparent profit without a buyer cost basis, hauling cost or compliance expense.

**Evidence.** `dailyManureKg` creates storage volume from herd head (`src/farmbench/engine/manure-storage.ts:264`); `haulManure` pays `kg × 1.2` cents on sell and charges only freight (`src/farmbench/engine/manure-storage.ts:377`, `:404`). `distanceKm: 0` is valid. The sold manure is also retained as a new inventory lot valued at the same revenue (`:432`), so cash and inventory value are both credited without a balancing asset/debit. **Source-verified.**

**Exact fix.** Require priced loading/export handling and nonzero freight or a local buyer quote; settle from a catalog-derived net price. Generate storage from the same captured manure ledger used by application. Add a zero-distance sale rejection and a manure-profit guard.

---

## Medium

### M1 — NEW — Diagnostics trust caller skill and are not health-linked

**Evidence.** `run_herd_diagnostic` reads `operatorSkill` from arguments (`src/farmbench/tools/registry/herd-health.ts:67`); the engine only compares the number (`src/farmbench/engine/herd-health-programme.ts:150`). Results are uniform draws unrelated to disease/SCC/lameness/parasites (`:159`). Assisted birth similarly accepts caller `skill` (`src/farmbench/tools/livestock/registry-livestock-husbandry.ts:696`). **Source-verified.**

**Fix.** Resolve skill from `operatorId`/owner state; derive diagnostic signal from the relevant herd state with bounded noise. Add low-skill worker and healthy-versus-sick diagnostic tests.

### M2 — NEW — Cross-year dates are clipped and caller gestation can diverge from live gestation

**Evidence.** Sync AI uses `Math.min(365, day + interval)` (`src/farmbench/engine/advanced-reproduction.ts:166`); health tasks do the same (`src/farmbench/engine/herd-health-programme.ts:107`). `breedLivestock` accepts arbitrary positive gestation and schedules it (`src/farmbench/tools/livestock/registry-livestock-husbandry.ts:234`, `:499`), while the tick always uses the canonical window. `get_herd_status.calvingDate` omits year (`src/farmbench/tools/registry/foundation.ts:480`). **Source-verified.**

**Fix.** Use one absolute-date normalizer for all breeding/health schedules; derive gestation from canonical species data; publish `(dueYearIndex, dueDay)` consistently.

### M3 — NEW — Second births inherit colostrum-fed counters

**Evidence.** `recordHerdBirth` preserves prior `calvesFed`/`calvesMissed` and only raises `newborns` (`src/farmbench/engine/livestock-nutrition.ts:345`). **Source-verified.**

**Fix.** Reset per-birth fed/missed counters and identity while retaining only intentional reserve carry-over. Add a two-birth test proving the second calf reopens the colostrum alert and neonatal risk.

### M4 — NEW — Dairy SCC, temperature and dry-off readouts use conflicting policies

**Evidence.** Collect hard-dumps SCC >400 (`src/farmbench/tools/livestock/registry-livestock.ts:742`) while calibrated settlement rejects at 750k (`src/farmbench/engine/calibrated-livestock.ts:191`). Sale clamps tank temperature before `milkAndBlock` (`src/farmbench/tools/livestock/registry-livestock-sales.ts:531`), making its temperature branch unreachable. Herd/observation `dumpShare` is binary above 3 C (`src/farmbench/tools/registry/foundation.ts:457`; `src/farmbench/engine/observe-views.ts:1427`), unlike the graded engine gate. Dry-off alerts still use day 305 (`src/farmbench/engine/observe-alerts.ts:1039`) while production stops at day 245. **Source-verified.**

**Fix.** Use one SCC policy and one graded tank policy end-to-end; publish `tankDumpShare`; use `dairyDryOffDue` in alerts. Persist milk-lot quality at collection rather than re-deriving from current herd state.

### M5 — NEW — Cattle market reports and bids are dead; weight advice does not affect price

**Evidence.** `MARKET_REPORTS` includes cattle/hog (`src/farmbench/engine/market-rhythm.ts:31`), but price updates skip keys absent from `market.pricesCents` (`:103`). `cashBidCents` is crop-price-only (`:137`); no cattle price is seeded. `weightClassAdvice` is not consumed by sale settlement (`:155`). **Source-verified.**

**Fix.** Add cattle/hog price series, apply report steps, and connect cash bid/weight class to one sale quote used by all cattle outlets.

### M6 — NEW — Manure winter compliance is caller-controlled and application is free

**Evidence.** `apply_manure` accepts AU, snow, frozen ground and emergency variance from arguments (`src/farmbench/tools/registry/manure.ts:284`, `:402`). It reports labor/machinery/spreading cost as not modeled (`:619`). `manureHandlingEconomics` has no live caller. Feedlot storage maps to the 25 kg beef baseline instead of 20 kg (`src/farmbench/engine/manure-storage.ts:180`); compost always uses beef profile (`:576`). **Source-verified.**

**Fix.** Derive compliance context from state/weather and a recorded variance; post handling costs through a work order; use correct species/capture profiles.

### M7 — PARTIAL — Orientation alerts use generic needs and incomplete status

**Evidence.** Reserve alerts use 5 kg/30 L defaults (`src/farmbench/engine/livestock-reserves.ts:716`; `src/farmbench/engine/observe-alerts.ts:1184`). Advanced-reproduction status omits normal breeding (`src/farmbench/tools/registry/advanced-reproduction.ts:85`). Starter poultry ranks ahead of cattle setup. **Runtime-probed/source-verified.**

**Fix.** Use catalog needs by species; include normal breeding in status; make opportunity ranking persona/domain-aware without hiding the starter-flock exit.

### M8 — NEW — Herd-work hours are not consumed; drench rules are incomplete

**Evidence.** `herdWorkCompletionGate` checks available hours (`src/farmbench/engine/herd-work.ts:126`) but completion does not spend them. `runDrenchDecision` accepts any non-empty product, consumes no inventory and hardcodes 56 withdrawal ticks (`:331`, `:367`). **Source-verified.**

**Fix.** Create/complete a capacity-consuming work ticket or decrement a phase budget; consume drench stock and use `TREATMENT_PRODUCT_RULES`.

### M9 — NEW — Housing is free and duplicate pasture assignment bypasses gates

**Evidence.** `invokeCreateHousing` appends only a housing record (`src/farmbench/tools/registry/housing.ts:121`). `assign_pasture` permits zero acres and skips crop/fence checks (`:622`), unlike `manage_pasture assign` (`src/farmbench/tools/registry/field-work.ts:1008`). **Source-verified.**

**Fix.** Give housing capital/condition/upkeep/NAV, or document it as an explicit free abstract seam. Make both pasture assignment tools call one validator.

---

## Low

### L1 — NEW — Embryo transfer lacks biological readiness and record cap

**Evidence.** `transferEmbryo` checks species/open recipient but not donor pregnancy/embryo state or recipient age/condition; transfers are unbounded (`src/farmbench/engine/advanced-reproduction.ts:272`; `src/farmbench/engine/state/invariants-extra.ts:455`). **Source-verified.**

**Fix.** Validate donor/recipient readiness, require an embryo source, and cap retained transfers.

### L2 — NEW — `end_day` is reflection-only; full-day agents must use `advance_one_day`

**Evidence.** **Runtime-probed:** `end_day` returned `NOT_IN_REFLECTION` with `enablingTool: advance_one_day`. The public prompt's load-bearing rules do not make this distinction prominent enough for a text-only agent. See `src/farmbench/runner/dispatcher.ts:1225`.

**Fix.** Rename/document `end_day` as reflection close, or make it safely advance a full day outside reflection; add both to the prompt cheat-sheet.

### L3 — still-open — Legacy/advisory helpers remain disconnected from settlement

**Evidence.** `lactationCurveFraction`, `milkSccDiscountFactor`, default `shouldDryOff`, `manureHandlingEconomics`, and read-only replacement planning are not the live authorities for all paths. `replacementRate` now has a read-only caller (`src/farmbench/engine/livestock-genetics.ts:498`) but does not drive replacement decisions. **Source-verified.**

**Fix.** Wire helpers into the live path or mark/remove them as legacy; keep one authoritative implementation per policy.

---

## Prior-finding status table

| Prior ID | v5 status | Current evidence |
|---|---|---|
| N4 adult birth-year crash | **FIXED** | `purchaseBirthDate` clamps at `src/farmbench/engine/livestock-cohorts.ts:832`; runtime adult beef purchase succeeded |
| F1 winter forage fractional crash | **FIXED** | Integer consumption in `src/farmbench/engine/livestock-nutrition.ts:763`; 365-day dairy probe had no invariant crash |
| F2/F9 argument keys | **FIXED (specific)** | Handler keys are present; broader schema defect is NEW H9 |
| F3 breeding/calving/colostrum | **PARTIAL** | Chain is live and window is now 2 days; H2/H3/M3 remain |
| F4 sale aliases | **FIXED** | Cattle aliases settle through processed lots and `sell_product` |
| F5 calibrated dairy | **PARTIAL** | Wood/components/SCC and day-245 dry-off are live; NEW C1/M4 remain |
| F6 cow growth/feedlot payout | **still-open** | `GROWTH_SPECIES` still excludes cows; H7 adds carcass valuation defect |
| F7 processor gates/fees | **PARTIAL** | Unified gate/capacity now live on primary path; H5/H6 remain |
| F8 livestock tool gating | **FIXED** | `LIVESTOCK_ONLY_TOOLS` and prerequisites filter state availability |
| F10 alerts/herd status | **PARTIAL** | Rich alerts exist; M4/M7 remain |
| F11/N1 cattle profit levers | **FIXED** | Dairy/herd/health/processing levers exist; starter ranking is M7 |
| F12 starvation mortality stub | **FIXED** | `settleMortality` calls `dailyMortality` in the live tick |
| F13 vaccine fridge cosmetic | **FIXED** | Efficacy feeds vaccination and disease coverage |
| F14 hoof-trim dead end | **FIXED** | `runHoofTrimSession` completes booked sessions |
| F15 ration phases inert | **FIXED** | Feed phase is persisted and used; component truth is H8 |
| F16 grazing rotation dead | **FIXED** | Rotation/graze/rest paths are wired; duplicate assignment is M9 |
| F17 MMP unreachable/invisible | **still-open, escalated** | H4: runtime 400 AU exemption and no compliance-facility writer |
| F18 double milk multiplier | **FIXED** | Collect is ledger-neutral; settlement applies one multiplier |
| F19 movement/processor perimeter | **PARTIAL** | Primary gate fixed; alternate outlets/future slots/fees remain H5/H6 |
| F20 residue species maps | **PARTIAL** | Cull-cow covers both species; beef-calf still omits dairy (H5) |
| F21 dead/duplicate helpers | **PARTIAL** | Replacement helper is read-only; L3 tracks remaining drift |
| F22 realism tick cost | **still-open (not re-benchmarked)** | No cohort/individual full-year cost run completed |
| L1 parlor lead time | **FIXED** | `machineDelivered` gates collection; used parlor immediate |
| L2 robotic milker scale | **FIXED** | Minimum scale 40 matches dairy cap |
| L3 weight aliases | **FIXED** | Cattle aliases accepted; cattle bid/report is NEW M5 |
| L4 health status default herd | **still-open** | Defaults to first herd; explicit targeting remains prose-dependent |
| L5 stale docs | **not re-audited** | No additional documentation sweep beyond required lat files |
| N1 herd lever absent | **FIXED** | Present in opportunity catalog and observation |
| N2 fed-season attrition | **PARTIAL** | Runtime isolated water/shelter/cold-wet causes; accounting defect H3 remains |
| N3 lactation past dry-off | **FIXED** | Live production stops at day 245; stale alert is M4 |
| N5 handler vocabulary | **FIXED (specific)** | Keys exposed; H9 is the broader schema regression |
| Profitability | **PARTIAL / newly measured** | Seed-1 dairy −5,711,902c; beef probes −3,057,031c/−3,077,412c; feedlot runtime blocked |

## Recommended fix order

1. **C1** cooler capacity/power and **H1** lactating acquisition.
2. **H2/H3/M3** per-female reproduction, empty-herd semantics, complete mortality/death accounting and colostrum reset.
3. **H5/H6/H7** one sale gate, source-herd origin, future processor reservations, fees/transport and carcass valuation.
4. **H8/H10/H11** remove free feed, forage and manure value creation.
5. **H4/M6** make manure compliance reachable and state-derived.
6. **H9/M1/M2/M4/M5/M7/M8/M9** schemas, diagnostics, dates, dairy policy, cattle markets, alerts and capacity.
7. Re-run deterministic dairy, cow-calf and feedlot years on seed 1 and publish externally calibrated bands.
