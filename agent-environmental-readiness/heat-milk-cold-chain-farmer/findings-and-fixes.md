# Findings and fixes — heat-milk-cold-chain farmer

Severity-ranked findings from a source-verified audit of the bulk-tank cold-chain loop. Every section-4 symbol was opened in real source and its callers traced through `src/farmbench/engine/livestock.ts`, the event catalog, the tool registry, the ledger settlement path and the observation builder. The intended fixed-seed dispatcher/driver probe could not run because this environment injects `EIO`/`Input/output error` failures on most of `src/**` and `docs/**` (the events catalog JSON was recovered only after ~490 `stat` retries); no live model provider was used. Profit findings rest on the committed reference artifact as recorded by completed audits of this tree. Cross-references point to the stage documents in this folder.

## Summary table

| ID | Severity | Finding | Stage |
|---|---|---|---|
| F-01 | **Critical** | Ambient heat never warms the tank: `nextTankTempC` uses `ambientC` only under `coolerFailure`; hot days with a working cooler hold 3 °C. | 1–3, 5, 7 |
| F-02 | **Critical** | No cooling tool/action exists; recovery is automatic and `tankTempC` input keys are thermometer overrides, not state mutations. | 5 |
| F-03 | **High** | Cold chain is invisible: `HerdObservation` omits `tankTempC`; warm-tank alert passes `dumpShare: 0` and never fires; no pre-loss warning. | 1 |
| F-04 | **High** | `milkSpoilageShare` unreachable behind the binary >4 °C sale block; warmth is not a quality input; dumped milk has no grade. | 4, 6 |
| F-05 | **High** | Dumps mutate milk but post no ledger loss and persist no dumped value; `tankDumpNotice` is notice-only. | 3, 6 |
| F-06 | Medium-High | Trigger is rare and disconnected: `cooler_failure` p=0.02/2 ticks; `heat_wave` has no consumer; notices are after-the-fact. | 2, 3, 7 |
| F-07 | Medium-High | Warming/dump constants are flat and uncalibrated; 2 ticks always saturate to a full dump at 9 °C regardless of heat severity. | 2 |
| F-08 | Medium | Two dump thresholds double-count a warm-tank event (graded tick haircut + binary collect/sale block). | 3, 6 |
| F-09 | **Critical** | No fixed seed is profitable and no cold-chain driver, band or counterfactual can reward the play. | 7 |
| F-10 | Info (works) | `dairyTankTick`/`tankDumpNotice` wiring, real milk mutation, component/SCC cash settlement, event staging, clock and dual-basis scoring. | all |

---

## F-01 — Critical — ambient heat is disconnected from the tank

- **Evidence:** `nextTankTempC` (`src/farmbench/engine/dairy-operations.ts:97-115`) branches on `input.coolerFailure`: only the `true` arm reads `ambient` (`:104-109`, warming by `TANK_TEMP_RISE_PER_TICK_C = 3`); the `false` arm (`:110-113`) ignores `ambientC` and recovers toward `TANK_TEMP_TARGET_C = 3` by 1.5 °C/tick. `dairyTankTick` (`:143-157`) therefore returns 3 °C on every hot-but-healthy day. The wiring itself is correct: `src/farmbench/engine/livestock.ts:333-339` computes `runWx = weatherForRunDay(...)`, and `src/farmbench/engine/livestock-tick.ts:770` passes `ambientC: runWx.tMaxC`; `weatherForRunDay` is `src/farmbench/engine/weather.ts:956-970`. [[lat.md/weather#Daily weather]]
- **Effect:** the persona's edge — ambient heat warms bulk tanks and forces dumps — cannot occur. 35 °C heat is indistinguishable from 10 °C unless a `cooler_failure` event happens to be active.
- **Fix:** add a passive conduction term to `nextTankTempC` that applies without a fault, e.g. `passive = clamp((ambient - target) * conductivity, 0, maxPassive)` and `next = current + passive - coolerCapacityCPerTick`; set removal to 0 on fault. Persist a per-herd cooler capacity and feed it from the new `cooler` seam (F-02). Add a seeded test asserting `tankTempC` rises on a hot day with no event and that a serviced cooler holds the target.

## F-02 — Critical — no cooling or cooler-service action exists

- **Evidence:** a source scan of `src/farmbench/tools/` finds no `cool_tank`, `service_cooler`, `repair_cooler`, refrigeration or cooling-capacity action; `tankTempC` is written only inside `dairyTankTick` and persisted at `livestock-tick.ts:1010`. The `tankTempC` key in `V3_HANDLER_ARG_KEYS` (`src/farmbench/tools/input-schema-fallbacks.ts:83`), merged by `fallbackArgKeysFor` (`:240-247`), is read as a caller thermometer override in `registry-livestock.ts:703-706` and `registry-livestock-sales.ts:572-581`; neither handler writes `herd.tankTempC`. [[lat.md/tool-catalog#Field and animals]] [[lat.md/tool-domains#Schema fallbacks]]
- **Effect:** the agent has no enabling tool for mitigation, and sending a low `tankTempC` bypasses the temperature gate without cooling anything — a free misrepresentation rather than a decision.
- **Fix:** add a `manage_dairy` tool group (file e.g. `src/farmbench/tools/livestock/registry-livestock-dairy.ts`, registered via `livestockToolEntries`) with `cool_tank`, `service_cooler`, and `get_dairy_status` actions that mutate a bounded per-herd `cooler` seam (`capacityCPerTick`, `powerKw`, `lastServiceDay`, `working`) and post power/repair cost to the ledger. Rename or remove the caller `tankTempC` argument until it can be validated against hidden truth.

## F-03 — High — the cold chain is not observable

- **Evidence:** `HerdObservation` (`src/farmbench/engine/observe.ts:193-207`) selects only id/species/head plus feed, health, water, productUnits, weight, lactationDay and breeding; the projection at `:708-745` adds no dairy fields. The alert block at `:1997-2018` calls `tankDumpNotice` with `dumpShare: 0` at `:2007`; since `tankDumpNotice` returns `null` unless `coolerFailure || dumpShare > 0` (`dairy-operations.ts:181`), a warm tank with no same-day notice emits no alert. Active `cooler_failure` events do appear via `observe.ts:881-889`, but only at onset — there is no `watch`/`warning` lead for a 2-tick fault. [[lat.md/tools#Observations]]
- **Effect:** an agent cannot see temperature, cooling capacity or risk before saleable milk is lost; it learns only from a rejection at collect/sell or an after-the-fact notice.
- **Fix:** extend `HerdObservation` with `tankTempC`, `coolerWorking`, `coolerCapacityCPerTick`, `lastMilkDay`, `scc` and milk components; populate them in the `observe.ts:708-745` map. Pass `tankDumpShare(herd.tankTempC ?? 3)` instead of `0` at `:2007` and add a `requires` naming the new cool/dump tool. Publish `eventStage` watch/warning alerts for `cooler_failure` (`events-breadth.ts:59+`).

## F-04 — High — graded warm-milk quality is dead code

- **Evidence:** `milkSpoilageShare` (`dairy-operations.ts:193-209`) has one production caller, `registry-livestock-sales.ts:598`, after the sale has already passed `milkAndBlock`'s `tankCoolingOk(tankTempC <= 4)` gate at `:394-440` (`dairy-operations.ts:286`). Warmth >4 °C returns early; warmth ≤4 °C yields `milkSpoilageShare = 0` (`dairy-operations.ts:200`). `milkSettlementMultiplier` (`:410-420`) and `milkGrade` (`:228-232`) take no temperature input. Dumped milk records no `dumpedKg` even though `MilkingResult` defines it (`:34`).
- **Effect:** there is no partial quality penalty for warm milk — only an all-or-nothing sale block — so "protecting quality" is not a graded outcome an agent can optimize.
- **Fix:** remove the binary temperature block from `sellLivestockProduct`; apply `milkSpoilageShare` to `revenueCents` with a hard refusal only at ≥ `TANK_TEMP_FULL_DUMP_C`. Add a cold-chain term to `milkSettlementMultiplier`/`milkGrade`, recalibrate the flat 12-hour spoilage divisor, and persist/echo the applied share (it is currently reported as always 0 at `registry-livestock-sales.ts:722`).

## F-05 — High — dumps are not settled or auditable

- **Evidence:** `tankDumpNotice` (`dairy-operations.ts:171-190`) returns a `TankDumpNotice` message and is used only to post a `NoticeState` (`livestock-tick.ts:922-940`); the real mutations are the `(1 - tankDumpShareValue)` production factor (`livestock-tick.ts:847`), `productUnitsPerHead = 0` (`:829-830`) and the nightly `productUnits: 0` (`:1013`). The collect dump decrements units and returns `dumpedUnits` (`registry-livestock.ts:722-748`), and the night-emergency path zeroes dairy product units (`labor.ts:1232-1240`). None posts a `losses` ledger entry or persists a value. [[lat.md/finance#Night settlement]]
- **Effect:** the realized cost of dumps exists only as missing revenue; an agent cannot reconcile heat-driven loss against its cash or NAV.
- **Fix:** introduce one `recordMilkDump(state, herd, share, reason)` helper used by all three paths: mutate `productUnits`, append a bounded `dumpRecords` entry with kg/value/reason, and post a balanced `losses`/`inventory` entry at catalog milk price. Echo totals in the collect/sale response and `buildObservation`, and add a dump-loss line to `computeDetailedNav` (`scoring.ts`).

## F-06 — Medium-High — rare, after-the-fact fault trigger

- **Evidence:** `cooler_failure` is defined with `annual_probability: 0.02`, `duration_ticks: 2` (`src/farmbench/catalog/data/events/events.json:113-119`), staged by `createEventSystem` (`events.ts:84-140`) and read by `isEventActive` (`livestock.ts:326-330`). `heat_wave` (`events.json:158-165`, p=0.15) is referenced only by a union (`weather.ts:978`) and `EVENT_MAGNITUDES` (`events-breadth.ts:19`), never by a running system. The tick notice is gated on `night` (`livestock-tick.ts:925`).
- **Effect:** most fixed seeds see zero cooler failures; when one occurs the agent typically learns after the tank has already warmed, and heat waves do nothing.
- **Fix:** stage `heat_wave` into the livestock/tank path (e.g. raise ambient and cooler load while active), and either raise `cooler_failure` frequency or drive it from sustained high ambient. Emit `watch`/`warning` stages via `eventStage` and allow the evening pre-commitment path ([[lat.md/scheduler#Standing night automations]]) to stage a cool/dump action.

## F-07 — Medium-High — uncalibrated tank physics

- **Evidence:** `TANK_TEMP_SAFE_MAX_C = 4`, `TANK_TEMP_FULL_DUMP_C = 9`, `TANK_TEMP_RISE_PER_TICK_C = 3`, `TANK_TEMP_RECOVERY_PER_TICK_C = 1.5`, `TANK_TEMP_AMBIENT_C = 20` (`dairy-operations.ts:84-94`) are flat constants. With a 2-tick fault, 3 → 6 → 9 °C always reaches the full-dump threshold whenever ambient ≥ 9, independent of the actual heat magnitude; the graded 4→9 band (`tankDumpShare`, `:117-130`) gets at most one intermediate tick. No milk mass, tank volume or cooler power appears anywhere.
- **Effect:** even after F-01 is wired, heat severity would not differentiate outcomes — the model has no physical calibration.
- **Fix:** parameterize temp rise by `(ambient - tankTemp) × conductance / (milkMass × specificHeat)` and cooler removal by published capacity; source the constants into `calibrated-livestock.ts#CALIBRATED_DAIRY` or the source register, and add a property test over ambient/tank-duration triples producing monotone, non-saturating dump shares.

## F-08 — Medium — two dump thresholds double-count

- **Evidence:** the graded tick haircut `(1 - tankDumpShareValue)` (`livestock-tick.ts:847`) and the binary collect/sale block `tankCoolingOk(tankTempC <= 4)` (`registry-livestock.ts:722-748`, `registry-livestock-sales.ts:394-440`) both fire for a warm tank. `tankCoolingOk` (`dairy-operations.ts:76`) and `tankDumpShare` (`:117-130`) use the same 4 °C threshold but incompatible semantics.
- **Effect:** a 6 °C tank loses 40 % of production *and* all collectable milk; there is no single authoritative dump share, so settlement and observation disagree about what was lost.
- **Fix:** make the collect/sell gate call `tankDumpShare(tankTempC)` and scale the collectable quantity by `1 - share`, with a hard block only at full dump; reuse the same helper in `buildObservation` (F-03) so one curve drives mutation, notice and settlement.

## F-09 — Critical — no profit or counterfactual for the cold chain

- **Evidence:** `docs/reference/scripted-year-baseline.json` records `profitCents` −5,634,594 / −5,100,325 / −4,928,778 (seeds 1/2/3), all `profitable:false`, one harvested lot, as cited by completed audits of this tree; `README.md:3-7,48` and [[lat.md/validity-evidence#Baselines]] confirm no profitability floor. `LifecycleDriverId`/`LIFECYCLE_DRIVERS` (`runner/lifecycle-drivers.ts`) and `SCENARIOS` (`runner/scenario-library.ts`) publish no dairy/cold-chain band ([[lat.md/runner-scripts#Lifecycle drivers]]). `scoreFarmRun` has no milk/tank/dump bucket.
- **Effect:** even a fully implemented cold chain could not be shown to pay, and no test would catch regressions that make it cosmetic again.
- **Fix:** after F-01–F-06, add a `cold_chain_response` lifecycle driver/scenario with protected vs naive arms, publish `DRIVER_BANDS`, and assert higher saleable milk and NAV for the protected arm on `--seed 1`. Add a metamorphic relation on dumped/discounted cash ([[lat.md/validity#Exploits, metamorphic, and counterfactual]]). Rebalance fixed costs/yields and enforce a published profitability floor in `scripts/check-reference-year.ts` and the V-gates; regenerate the artifact only through the reviewed `bun run reference:year` path.

## F-10 — Info (verified working, no fix required)

- `dairyTankTick` and `tankDumpNotice` exist, are imported and called on every tick (`dairy-operations.ts:143-190`; `livestock-tick.ts:764-773,922-940`), and mutate real state (`tankTempC` persisted at `:1010`, `productUnits` zeroed at `:1013`).
- `cooler_failure` is a real catalogued event (`events.json:113-119`) staged by `createEventSystem` (`events.ts:84-140`); active events appear in observations (`observe.ts:881-889`).
- Component/SCC quality is derived (`dairy-operations.ts:373-401,410-453,481-506`), applied at settlement (`registry-livestock-sales.ts:561`) and paid as cash with `cash`/`inventory`/`livestock_sales` ledger entries (`:636-690`).
- Collect books a ledger-neutral lot and stamps milking timestamps (`registry-livestock.ts:773-812`); high-SCC milk is genuinely dumped (`:722-748`).
- The 4-phase/365-day clock (1460 ticks; `clock.ts#PHASE_WINDOWS`, `calendar.ts#TICKS_PER_CROP_YEAR`), shared invariant gate and dual-basis scoring (`scoring.ts#scoreFarmRun`) are intact. [[lat.md/simulation#Phase clock]] [[lat.md/scoring#NAV and outcomes]]

## Recommended fix order

1. **F-01, F-02** — make ambient heat move the tank and give the agent a cooling/service action with enabling tools; without these the loop has no cause and no lever.
2. **F-03, F-06** — expose tank temperature/cooling status and add a pre-fault warning so the new action can be used before milk is lost; stage heat waves into the tank path and make faults frequent enough to matter on a fixed seed.
3. **F-04, F-08** — unify the two dump thresholds and replace the binary sale block with a graded spoilage/quality discount that reaches cash.
4. **F-05, F-07** — book dumps as explicit ledger losses with auditable NAV lines, and calibrate the tank physics so heat severity and cooler capacity change outcomes.
5. **F-09** — add the cold-chain driver/band and counterfactual, rebalance economics, enforce a profitability floor, then verify on `--seed 1` through `createRun` → `createSession` → `invokeTool` once runtime EIO failures are lifted.
