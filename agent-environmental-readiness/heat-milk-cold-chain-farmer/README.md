# Heat-milk-cold-chain farmer — agentic readiness audit

This folder audits whether an agent playing **one narrow environmental lens** — ambient heat warming the bulk tank, forcing milk dumps and cutting saleable milk and quality — can run a profitable dairy cold-chain season through FarmBench's public tool surface. The persona watches heat, tank temperature and cooler status, decides when milk must be dumped, and protects saleable milk and quality; it does not run breeding, health campaigns, grain marketing or crop work. Cold-chain protection is the whole edge.

## Scope and method

- Grounded in every non-test `lat.md` doc (skipping `lat.md/tests/**` and `.cache`, and the `plans/`/`deferred/` trees), especially [[lat.md/livestock]], [[lat.md/livestock-systems]], [[lat.md/crops]], [[lat.md/enterprise-economics]], [[lat.md/weather]], [[lat.md/tool-domains]], [[lat.md/tool-catalog]], [[lat.md/tools#Observations]], [[lat.md/simulation]], [[lat.md/scoring]], [[lat.md/validity-evidence]], [[lat.md/agent-readiness]], plus root `README.md`.
- Every section-4 symbol was opened in real source under `src/`: `dairy-operations.ts` (`dairyTankTick`, `tankDumpNotice`), `livestock-tick.ts` (ambientC wiring), `weather.ts#weatherForRunDay`, `observe.ts#buildObservation`, and `tools/input-schema-fallbacks.*`. Callers were traced through `src/farmbench/engine/livestock.ts`, the event catalog, the tool registry, and the ledger settlement path.
- Intended lightweight runtime checks (`bun run farmbench --help`, `catalog check`, a short seeded driver) could **not** complete: this environment injects `EIO`/`Input/output error` failures on most of `src/**` and `docs/**` (including the events catalog JSON, which was recovered only after ~490 `stat` retries). Source verification plus committed-artifact evidence therefore carries the findings; no live model provider was invoked.

## Verdict

**Not agent-ready.** The cold-chain machinery is partially real: `dairyTankTick` (`src/farmbench/engine/dairy-operations.ts:143-157`) and its callers genuinely persist `herd.tankTempC`, scale milk by `(1 - tankDumpShare)` (`src/farmbench/engine/livestock-tick.ts:828-859`), zero `productUnits` on a full dump (`:1013`), post `WARM_TANK`/`COOLER_FAILURE` notices, and settle component/SCC quality to cash through `milkSettlementValueCents` (`src/farmbench/tools/livestock/registry-livestock-sales.ts:561`). But the persona's premise is broken: **ambient heat cannot warm a tank with a working cooler** — `nextTankTempC` uses `ambientC` only while a `cooler_failure` event is active (`dairy-operations.ts:97-115`), so a 35 °C day leaves the tank at the 3 °C target. That event is rare (`annual_probability: 0.02`, 2 ticks; `src/farmbench/catalog/data/events/events.json:113-119`), the `heat_wave` event has no production consumer (`events.json:158-165`), no tool can cool or service the tank, `tankTempC` is omitted from `HerdObservation` (`observe.ts:193-207`), and the warm-tank alert is constructed with a hardcoded `dumpShare: 0` (`observe.ts:2007`) so it never fires for a warm-only tank. Graded warm-milk quality (`milkSpoilageShare`, `dairy-operations.ts:193-209`) is unreachable behind a binary >4 °C sale block, and dumps post no ledger loss. No fixed seed is profitable and no cold-chain driver or counterfactual exists.

## Document index

| Stage | Document | One-line status |
|---|---|---|
| 1. Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Weather and notices read; tank temperature/cooling capacity are not observable and no pre-loss alert fires. |
| 2. Tank warming | [stage-2-tank-warming.md](stage-2-tank-warming.md) | Tick wiring is real, but ambient heat is ignored unless a rare cooler fault fires; constants are uncalibrated. |
| 3. Dump decisions | [stage-3-dump-decisions.md](stage-3-dump-decisions.md) | Dumps remove real milk, but the engine decides them; the agent has no dump tool and no cost line. |
| 4. Quality | [stage-4-quality.md](stage-4-quality.md) | Component/SCC discounts reach cash; warm-milk spoilage is dead code and dumped milk has no grade. |
| 5. Mitigation | [stage-5-mitigation.md](stage-5-mitigation.md) | **No cooling tool exists**; recovery is automatic, and `tankTempC` args are thermometer overrides, not actions. |
| 6. Settlement | [stage-6-settlement.md](stage-6-settlement.md) | Milk sales settle cash and quality; the realized cost of dumps is never posted or reconciled. |
| 7. Profit | [stage-7-profit.md](stage-7-profit.md) | **All fixed seeds lose ~$50k; no cold-chain driver/band/counterfactual rewards the play.** |
| Fixes | [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked F-01…F-10 with exact file/symbol fixes and recommended fix order. |

## Cross-cutting facts

- The phase clock is 4 phases × 365 days = 1460 ticks (`src/farmbench/engine/clock.ts#PHASE_WINDOWS`, `src/farmbench/core/calendar.ts#TICKS_PER_CROP_YEAR`); the livestock tick runs on every one of them, and `dairyTankTick` is called on each ([[lat.md/simulation#Phase clock]], [[lat.md/core-primitives#Calendar]]).
- `standard` is the default ruleset; the dairy tank path is not realism-gated. The standard opening has a `layer` herd (`src/farmbench/engine/scenario.ts:116-117,428`), not a dairy herd, so the persona must first buy one through `buy_livestock` (dairy reachability was closed in an earlier remediation; [[lat.md/agent-readiness#Post-v2 remediation pass (current implemented state)]]).
- Ambient heat reaches the tick: `src/farmbench/engine/livestock.ts:333-339` calls `weatherForRunDay` (`weather.ts:956-970`) and passes `runWx.tMaxC` as `ambientC` (`livestock-tick.ts:770`). Normal July `tMax` ≈ 30 °C (`weather.ts:72-90`); the `heat` climate regime adds +4 °C (`weather.ts:632`) but year 0 (the 365-day default) is neutral, and the tank still ignores it without a fault.
- Two different dump thresholds coexist: a graded production haircut for 4–9 °C in the tick (`dairy-operations.ts:117-130`, `livestock-tick.ts:847`) and a binary `tankCoolingOk(tankTempC <= 4)` sale/collect block (`dairy-operations.ts:76,286`; `registry-livestock.ts:722-748`; `registry-livestock-sales.ts:394-440`). They double-count the same warm-tank event.
- `tankTempC` is persisted on `HerdState` (`livestock-tick.ts:1010`) and accepted as an input key (`src/farmbench/tools/input-schema-fallbacks.ts:83`, merged by `fallbackArgKeysFor` at `:240-247`), but no handler writes it from an agent call. The key is a caller thermometer reading, not a cooling action.
- The only cold-chain triggers in the event catalog are `cooler_failure` (`p=0.02`, 2 ticks; `events.json:113-119`) and `heat_wave` (`p=0.15`, 10 ticks; `events.json:158-165`). `heat_wave` is referenced only by a type union (`weather.ts:978`) and a magnitude band (`events-breadth.ts:19`), never by a running system.
- Reference evidence recorded by completed audits of this tree: `docs/reference/scripted-year-baseline.json` pins `profitCents` −5,634,594 / −5,100,325 / −4,928,778 for seeds 1/2/3, all `profitable:false`, one harvested lot; `README.md:3-7` and [[lat.md/validity-evidence#Baselines]] state no profitability floor is enforced.
