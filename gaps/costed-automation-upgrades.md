# Costed automation upgrades

## Gap

Automation exists only as a thin rule surface. `AUTOMATION_RULE_KINDS` lives in `advanced-systems-state.ts`, `set_automation` adds/cancels bounded rules, and `runNightAutomations` (`lat.md/scheduler.md#Standing night automations`, `src/farmbench/engine/automation.ts`) executes exactly one kind: `irrigation_timer` proposes an `irrigate` work order when moisture is below a threshold. Every other rule kind records a `no_execution_seam` notice. There is no purchased automation asset, no capital cost, no maintenance, no power dependency, no labour displacement, and no honest statement of what automation still needs humans for.

The user's requirement: *"it shouldn't be something they just by default have, it should be an expensive/late-stage upgrade.. a basic chicken coop shouldn't be automated but a multi-million dollar building should have some forms of automation built in, but then a robotic milker probably still also needs farm hands to attach the udder milkers."*

## Why this matters for the benchmark

Automation is a genuine strategic decision: spend capital now to buy consistency, night-time response, and labour savings later — or stay manual and keep cash. A good agent should recognize when scale justifies it and when it is a money pit. A benchmark where automation is free or automatic cannot test that.

## Proposal

### 1. Automation as capital assets, not free rules

Add an `automation` seam (or extend `structures`/`advanced-systems-state`) holding installed automation assets:

```ts
type AutomationAsset = {
  id: string;
  kind: AutomationKind;
  installedDay: number;
  linkedAssetId: string;        // building / herd / pivot / field group it serves
  capitalCostCents: number;
  annualMaintenanceCents: number;
  powerKwhPerDay: number;
  labourHoursSavedPerDay: number;
  labourHoursStillRequiredPerDay: number;  // the "attach the udders" term
  consistencyMultiplier: number;           // <1 reduces outcome variance / slip losses
  condition: number;                       // wear, links to upkeep
  enabled: boolean;
};
```

`AutomationKind` expands beyond `irrigation_timer`:

- Crop: `irrigation_timer`, `fertigation_doser`, `variable_rate_controller`, `auto_spot_spray`, `greenhouse_climate`, `grain_dryer_controller`.
- Livestock: `auto_feeder`, `auto_waterer`, `robotic_milker`, `auto_scraper`, `ventilation_controller`, `climate_brooder`, `auto_sorter`, `egg_collector`.
- Infrastructure: `generator_auto_transfer` (see `infrastructure-and-utilities.md`), `pump_controller`.

### 2. Eligibility, scale, and the "built in at scale" rule

- `canInstallAutomation(state, kind, target): { ok } | { reason }` gates on linked infrastructure, enterprise scale, and available capital/credit. Examples:
  - `robotic_milker` requires a dairy herd of N head and a qualifying freestall/confinement building (`HOUSING_KINDS`, `lat.md/livestock-systems.md#Housing and grazing`) — not a backyard cow.
  - `auto_feeder` requires a confinement/freestall setup; free-range/pasture systems cannot use it.
  - `greenhouse_climate` requires a greenhouse structure (see `crop-care-expansion.md#Protected cultivation`).
  - `egg_collector` requires a layer-house/poultry enterprise (see `animal-care-expansion.md`).
- **Large facilities come with baseline automation by construction.** When `build_structure` creates a multi-million-dollar confinement building, attach a baseline set of automation assets at part of its capital cost (ventilation, feeding, manure scraping). A basic coop/brooder gets none. This makes "automation is for scale" a physical fact, not a player choice.
- Retrofitting an existing small building is possible but priced at a premium, so early-game automation is usually a mistake.

### 3. Real execution, with honest labour terms

Implement executors in `runNightAutomations` and, where they must act intraday, in the relevant phase TickSystem:

- Each enabled asset, when its trigger fires, produces **auditable effects** through `effects.ts#applyEffects`/`commands.ts#executeCommand` (`lat.md/engine-support.md#Effects and commands`) — e.g. `auto_feeder` posts a feed draw and ration effect, `robotic_milker` posts a milk-yield effect and still books `labourHoursStillRequiredPerDay` of crew time for attachment and cleaning.
- `consistencyMultiplier` reduces variance and the night-response penalty (illustratively, fewer missed night checks, steadier intake via `heatIntakeFactor`/`thermalBandsForDay`, less `dairyTankTick` temperature excursion) — but never *eliminates* work or risk.
- **Failure modes:** automation depends on power and capital. A `power_outage` event or a depleted maintenance/upkeep debt (`upkeepDebtByCategory`, `assetDebtHaircutPct`, `lat.md/machinery-labor.md#Inputs and upkeep`) disables assets or degrades them. A robotic milker during an outage produces nothing and still needs hands. This is what makes the upgrade a tradeoff rather than a free win.
- Replace `no_execution_seam` notices with real outcomes for the implemented kinds; keep the seam notice only for genuinely unimplemented kinds.

### 4. Cost/labour/consistency tradeoff table (design intent)

| Automation | Buys | Still needs | Fails when |
| --- | --- | --- | --- |
| `irrigation_timer` | timeliness, night response | pump/well capacity, scouting verification | power outage, frozen lines |
| `robotic_milker` | steady milking schedule, fewer owner hours | hands to attach cups, cleaning, vet checks | outage, maintenance debt, SCC spike |
| `auto_feeder` / `auto_scraper` | ration consistency, bunk space (`assessBunkSpace`) | feed delivery, mineral checks | jam, power, feed shortage |
| `ventilation_controller` | heat/cold stress reduction (`thermalBandsForDay`) | filter/bed maintenance | outage, sensor fault |
| `egg_collector` | daily egg labour saved | nesting hygiene, grading, cooling | outage, dirty nests |
| `greenhouse_climate` | season extension, VPD control | pruning, harvest, energy bill | outage, boiler failure |

The numbers must make small-scale automation uneconomic — that is the whole point of the late-stage-gate requirement.

### 5. Tools and observation

- New: `buy_automation`, `service_automation`, `set_automation_rule` (extend `set_automation` with a `kind` that maps to an installed asset), `get_automation_status`.
- `get_automation_status` reports installed assets, capital/maintenance/power costs, hours saved vs. still required, condition, enabled state, and outage exposure — all observable to a farmer.
- `get_machinery_status`/`get_upkeep` link in automation condition and debt.

## Accelerators already in the repo

- `lat.md/scheduler.md#Standing night automations` and `src/farmbench/engine/automation.ts` — the existing rule surface and Night hook.
- `lat.md/engine-support.md#Effects and commands` — auditable `PostEffect`/`CommandPlan` plumbing.
- `lat.md/machinery-labor.md` — `applyMachineWear`, `upkeepDebtByCategory`, `assetDebtHaircutPct`, `loadedWageCentsPerHour`, `phaseCapacity`.
- `lat.md/enterprise-economics.md#Upkeep, insurance, and lending` — `applyUpkeepDeferredAccrual`.
- `lat.md/livestock-systems.md#Nutrition and growth` — `thermalBandsForDay`, `heatIntakeFactor`, `assessBunkSpace`, ration evaluation.
- `lat.md/livestock.md#Dairy and processing` — `dairyTankTick`, `lactationCurveFraction`, `milkSccDiscountFactor`.
- `lat.md/events-markets.md#Events` and `weather.ts` — `power_outage` event kind already exists (`src/farmbench/engine/weather.ts` event list).

## Neutrality, determinism, and tests

- **Neutral scoring:** automation earns no score by existing. It changes NAV only through capital spent, maintenance/power/credit costs, labour saved, and outcome consistency. `runAdvancedSystemsExploitChecks` must confirm neutrality.
- **No free lunch:** enforce `labourHoursStillRequiredPerDay > 0` for livestock automation, require power/maintenance, and price retrofits so a naive early purchase lowers NAV.
- **Determinism:** automation outcomes and failures draw from a dedicated stream (`automation`), addressed by seed/day/asset id; condition/wear is deterministic.
- **Invariants:** an enabled rule must have an installed, serviced asset; `linkedAssetId` exists; costs are non-negative safe integers; automation debt is bounded; no `no_execution_seam` for implemented kinds.
- **Tests:** automation is uneconomic below the scale gate and beneficial above it; robotic milker still books hands; outage disables assets and hurts cold chain/milking; maintenance debt degrades output; night executor produces the same effects as the manual work order; dual-basis NAV reconciles; exploit bots cannot profit from free automation.
