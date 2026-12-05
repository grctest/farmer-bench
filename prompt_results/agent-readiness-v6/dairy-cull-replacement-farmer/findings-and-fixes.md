# Findings and fixes — dairy cull & replacement (prompt 72)

Ranked per §6. DC-01 confirmed open; DC-02 resolved (not re-reported beyond
the Low residual DC-09). All claims **source-verified**; regressions proposed,
none run.

## DC-04 (Critical) — repeat same-day cull duplicates genetics ids → invariant corruption
- Evidence: `cull_livestock` appends ids
  `${herdId}-C{year}-{day}-{headIndex+1}` restarting at 1 per call
  (`animal-care.ts:1028-1036`); `appendGeneticsRecord`
  (`livestock-cohorts.ts:968`) has no uniqueness guard; the genetics invariant
  throws on duplicate ids (`invariants-advanced-systems.ts:873-886`). Two
  culls of one herd on one day therefore persist a state the next validated
  tick/read rejects — harness crash from a legal tool sequence. (Runtime
  trigger not probed; the id collision is deterministic from source.)
- Fix: derive the sequence from existing records (as `buyLivestock` does with
  its purchase prefix, `registry-livestock-sales.ts:2165`): count existing
  `${herdId}-C{year}-{day}-` records +1, or use a persisted high-water mark.
- **+ regression:** cull 2 head, then cull 2 more same herd/day → four unique
  genetics ids; `assertStateInvariants` passes; cash = 2×(2-head payout).
- **− regression:** cull exceeding head → `INSUFFICIENT_INVENTORY`, no records
  appended, state unchanged.

## DC-01 (High) — caller-started mid-lactation purchases at fixed heifer price
- Evidence: `purchaseLactationDay` (`dairy-operations.ts:304`) honours
  `lactationDay` whenever present (or `lactating:true`+value), clamped 0–305;
  `buyLivestock` prices every dairy head at catalog 200000¢ regardless
  (`registry-livestock-sales.ts:1872`, `animals.json:130`), applies it only on
  the new-herd branch (l.2108), yet reports it on restock (l.2245).
- Fix: ignore caller `lactating/lactationDay` (add both to
  `ignoredPurchaseArgs` with echo) **or** price lactating purchases from a
  catalog lactation curve (price × DIM factor) and apply/report consistently
  on both branches. Preferred: ignore + echo (honest-baseline pattern used for
  age/bred at l.1816).
- **+ regression:** `buy_livestock dairy_cow lactationDay:55` (no existing
  dairy herd) → herd `lactationDay` absent/0, `ignoredArgs` contains
  `lactationDay`, price 200000¢/head.
- **− regression:** restock existing herd with `lactating:true` → same echo,
  herd lactation unchanged, result `lactationDay` reflects persisted truth (0/unset).

## DC-03 (High) — three divergent cull quotes; cull_livestock pays undiscounted
- Evidence: `cull_livestock` pays `defaultCullPriceCentsPerHead × transport`
  with no `cullPriceCurve`/procedure adjustment (`animal-care.ts:997-1015`);
  `manage_livestock sell` pays curve(+floor)×procedure
  (`registry-livestock.ts:2632-2648`); observation `readQuoteCentsPerHead`
  applies curve but not procedure/floor (`observe-views.ts:1069`).
  A `dairy_cow`-class herd therefore earns ~1/0.6× more via `cull_livestock`.
- Fix: single quote authority — `cull_livestock` settles through
  `cullQuoteForHerd` (keeping its transport multiplier as an explicit,
  documented extra if intended); observation read-quote calls the same
  helper. Publish `quoteBasis` in results.
- **+ regression:** same herd/day: observation quote = `cull_livestock` payout/head
  = `sell` payout/head (before transport), for a dairy_cow-class herd.
- **− regression:** prime herd quote unchanged under all three reads;
  caller `cullClass:'prime'` on a dairy_cow-class herd still cannot upgrade.

## DC-05 (Medium) — dairy cull-class SCC unit bug + DIM-0 false cull
- Evidence: `cullClassForHerd` dairy branch (`livestock-cohorts.ts:1593`)
  `scc >= CALIBRATED_DAIRY.sccPenaltyMinCellsPerMl` (350000 cells/mL,
  `calibrated-livestock.ts:214`) vs herd SCC in thousands/mL (default 100);
  `lowYield` uses `dailyMilkKg` at DIM 0 = 0 < 15 (l.1586-1595).
- Fix: compare in one unit (`scc*1000 >= 350_000`, i.e. herd ≥350, or use
  `MILK_SCC_THRESHOLDS` consistently) and exempt `lactationDay===0`/dry herds
  from `lowYield` (yield signal only when lactating).
- **+ regression:** dairy herd scc 400 (herd units) → `dairy_cow` class with
  SCC reason; scc 100 DIM 0 just-calved → `prime`.
- **− regression:** scc 100 lactating low-yield DIM 200 → still `dairy_cow`
  via yield; chronic mastitis ≥3 unchanged.

## DC-06 (Medium) — welfare floor enforced only on processor doors
- Evidence: floor 50 (`livestock-constants.ts:7`) enforced at depth
  processor_delivery (`:569`) and via `processorDeliveryAcceptance`
  (`livestock-processing.ts:973`, used by both processor doors); live
  sell/auction/`cull_livestock`/`process_livestock` use welfare only as
  price multipliers. `lat.md/livestock-systems.md` l.107 states "The welfare
  floor is 50 for every buyer path" — code disagrees.
- Fix: either enforce `WELFARE_MINIMUM_STANDARD` in `livestockSaleGate`
  (single authority, all outlets) or correct the lat/doc claim to
  processor-only. Preferred: gate-level floor with `enablingTool` to welfare
  recovery actions.
- **+ regression:** welfare <50 herd → every outlet returns the same welfare
  refusal code, no cash/head movement.
- **− regression:** welfare ≥50 herd → all outlets proceed as today.

## DC-08 (Medium) — duplicate processor doors with different prices/gates
- Evidence: `processor_delivery` (book value × grade × acceptance) vs
  `send_to_processing` (dressing-% species bases, buyer-standing block,
  caller `pickupDay` must match slot exactly, species-only herd pick —
  `markets.ts:1230,1316`). Same herd/day/head can settle differently.
- Fix: converge both doors on one pricing helper (`processorPickupFromSale`
  already exists as the shared receivable builder,
  `livestock-processing.ts:488`) and one acceptance/standing check; keep
  tool names as aliases. Add `herdId` selection to `send_to_processing`.
- **+ regression:** identical herd/head/day via both doors → identical
  receivable amount and pickup day (modulo requested pickupDay).
- **− regression:** suspended processor standing blocks both doors with
  `BUYER_SUSPENDED`; slot-full day → `NO_DELIVERY_SLOT` on both.

## DC-10 (Medium) — caller-forged purchase attestations (counterparty, vet clearance)
- Evidence: `counterpartyId` taken from caller into the purchase movement
  (`registry-livestock-sales.ts:2024`); `veterinaryCleared/vetCleared` caller
  booleans (l.2000-2003) flow into `migrateRetiredHerdStamps` →
  `migrateHerdHealthStamps` (l.1696), shedding retired disease/quarantine
  stamps on replacement with no fee/certification check.
- Fix: default counterparty to `'breeding_stock'` and echo caller value in
  `ignoredArgs`; require a persisted vet-visit/treatment record (or charge
  the vet fee) before honouring clearance, else echo ignored.
- **+ regression:** buy with forged counterparty → movement shows
  `breeding_stock`, result lists `ignoredArgs:['counterpartyId']`.
- **− regression:** replacement after retired diseased herd without clearance
  record → disease/quarantine stamps carry (sale gate blocks), as today
  without the flag.

## DC-09 (Low) — replacement pressure advisory; get_genetics accepts caller rates
- Evidence: no production caller consumes `replacementTargetForHerd` output
  (stage 6 doc); `getGeneticsStatus` reads `cullRate/mortalityRate/growthRate`
  from input (`registry-livestock-depth.ts:830-836`) — `cullRate:0` zeroes
  `replacementDue`; out-of-range rates throw `RangeError` from
  `replacementRate` (`livestock-genetics.ts:373`) inside a read handler.
- Fix: ignore caller rates (echo them) or clamp with a domain
  `VALIDATION_ERROR`; document advisory-only status in both read descriptions.
- **+ regression:** `get_genetics {cullRate:0}` → default dairy rate 0.3
  reported, `ignoredArgs` echoes `cullRate`.
- **− regression:** `get_genetics {cullRate:2}` → structured validation
  result, no throw, no state change (read-only anyway).

## DC-07 (Low) — send_to_processing picks herd by species only
- Evidence: first herd matching species with enough head
  (`markets.ts:1230-1232`); no `herdId` arg — wrong-herd culls when several
  dairy herds exist.
- Fix: accept `herdId` (validate species/head), fall back to current pick
  only when absent, echo chosen herd in result (already does) + ignoredArgs.
- **+ regression:** two dairy herds → `herdId` targets the second specifically.
- **− regression:** unknown `herdId` → `UNKNOWN_HERD`, no slot booked.
