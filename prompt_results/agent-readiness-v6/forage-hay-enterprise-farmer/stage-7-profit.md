# Stage 7 — Profit and repeatability

**Persona/evidence header:** seed `'1'` (not dispatched), ruleset `realism_v1`, opening `standard`, horizon 365 days / 1,460 ticks. Evidence: `source-verified` arithmetic and `committed-artifact` prices. Runtime behavior was **not re-probed**; no full 365-day season was dispatched.

**Stage verdict: Not verifiable (source-only).** Technical support and economic viability are reported separately per the prompt. The source proves a repeatable cutting cycle, safe guard paths and a single NAV valuation of stored hay, but a fixed-seed 365-day run reaching terminal state was not probed, so no persona profit claim is made.

## Technical support: Partially functional

| Check | Result | Evidence |
|---|---|---|
| Repeat a cutting cycle | Pass (static) | one cut per field per crop-year; a second mow refused; a later bale prunes fully sold lots and reuses monotonic ids (`forage.ts:445-453, 1201-1205`) |
| Rain damage | Pass (static) | `cureWindrowDay` rain raises moisture +9, quality −6, `rainHits+1`; `foragePriceFactor` applies −15% and `baleForage` takes salvage 0.5/0.7 (`forage.ts:571-597, 1045-1076`) |
| Blocked baling | Pass (static) | `STORAGE_FULL`/`WET_BALING_COMBUSTION_RISK`/`PREREQUISITE` → `FORAGE_BALE_BLOCKED` notice; scheduler requeues and reverses costs (`scheduler/index.ts:2624-2643`) |
| Depleted lots | Pass (static) | `advanceForageNight` marks `depleted` at ≤1e-9 kg and prunes on the Night pass (`forage.ts:904, 960`); `sellSpotLot` syncs depletion (`engine/markets.ts:1103-1128`) |
| Year-boundary storage | **Partial** | spoilage streams and notice keys are year-indexed (`forage.ts:704, 798-803`), but `assertForageState` has **no** year/tick persistence validation of cut/harvest/order/budget dates (F23-14) |
| NAV once | Pass (static) | inventory bucket sums `state.inventory[].valueCents` once; no forage NAV bucket; `detailedNavSync` delegates to `computeDetailedNav` with no second hay valuation (`scoring.ts:766-779, 886-1014, 1922-1937`; `nav.ts#detailedNavSync:84-86`) |
| 365-day terminal state | **Not re-probed** | no dispatcher probe by operator instruction; source-only |

## Economic result: Not verifiable

No fixed-seed season was dispatched, so persona profitability is unestablished. Source-derived arithmetic (labelled `source-verified`, prices `committed-artifact`):

- **Yield per 40-acre alfalfa field:** `6,000 kg/ha × 0.404686 ha/ac × 40 ac = 97,125 kg` potential; `× 0.85` field factor `× settledQuality` (≈0.92 for a clean stand) `≈ 75,900 kg` baled. (Uses `FORAGE_CROPS.alfalfa.yieldKgHa`, `forageStandYieldFraction`, and `baleForage`'s `acresToHectares × cutYieldKgHa × 0.85 × windrowQualityFactor`, `forage.ts:506-507, 1070-1076`.)
- **Gross at catalog:** 75,900 kg × 18 c/kg ≈ **1,366,000 c**. With the early-cut factor 1.08 (day-0 dry cut) ≈ **1,475,000 c**; a rained-on late cut drops to 0.75 and the quality factor by up to 6 points per rain hit, a material haircut (`forage.ts:1037-1067`, `harvest.ts#foragePriceFactor`).
- **Per-cycle costs visible in source:** storage barn = 0 c/kg; bag = 2 c/kg (≈151,800 c for this field), bunker = 1 c/kg; seed-alfalfa 520 c/lb × 17.5 lb/ac × 40 ac = 364,000 c; mow/rake/bale work orders charge machine hours and operator wages through `createOperationWorkOrder`; lab test 4,500 c; RFV can scale value by 0.6–1.2.
- **Conclusion:** the per-cycle gross comfortably exceeds barn-storage and test costs and plausibly exceeds seed + work-order costs at the catalog price, so a hay enterprise is not obviously value-destroying per field. But this is **one cycle's arithmetic**, not a 365-day net (no taxes,interest, labor payroll across all phases, spoilage drag, or a second cutting are counted), and the committed reference baseline belongs to a different persona/seed. It cannot establish that *this* hay persona turns a profit over the horizon.

## Complete trace and invariants

`assertForageState` (`invariants-extra.ts:1652-1740`) is called unconditionally from `assertStateInvariants` (`invariants.ts:77,197`) and bounds field/lot/test collections at 24, checks unique ids, moisture/quality ranges, `quantityKg` finiteness and depleted consistency, one-to-one provenance↔inventory kg linkage, and non-negative budget/result days. The cheap per-tick `assertSummaryInvariants` (`invariants.ts:243-273`) does **not** call it, and the invariant has documented gaps (NaN admission on several fields, no year/tick persistence checks, weak test validation — findings F23-13/14/15/16).

Persistence across a tick is source-verified for the working path: windrows cure, lots spoil and tests resolve inside `advanceForageNight`, and a sale syncs provenance quantity to the remaining inventory row; NAV reads inventory value once. Persistence across a **year boundary** is only partially guarded — spoilage notice keys and combustion ids carry `clock.yearIndex`, but no invariant rejects a stale/future cut or harvest year, so `daysCuring = todayOrdinal − (cutYearIndex*365 + cutDay)` (`forage.ts:671-674`) can go wrong if such state were written.

## Regression scenarios

- **Positive (source check):** mow→rake→bale→test→sell one alfalfa field; after the sale the inventory row is gone, the provenance lot is `depleted` and pruned by the next Night, `cash` and `crop_sales` post once, and NAV inventory bucket drops by exactly the lot's `valueCents`.
- **Negative:** a repeat mow in the same crop-year returns `NO_FORAGE_STAND`; a 100%-full barn returns `STORAGE_FULL` with a named next storage; a hand-built forage state with `valueCentsPerKg: NaN`, a duplicate test id, or a cut dated after `clock.yearIndex*365 + clock.day` must (after the fixes) throw at `assertStateInvariants`.
- **Profitability (requires runtime, not run here):** dispatch seed 1 for 365 days through the public tool surface, record opening/terminal NAV via `scoreFarmRun`, and report profit; until then persona profitability is **not verifiable**.
