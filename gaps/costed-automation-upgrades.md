# Costed automation upgrades

> **Implementation status — Phase 3 (leverage):** capital automation assets, scale/cash gates, residual human labour, asset-gated rule execution with once-per-night wear/service, power dependency and real Night effects (feed/eggs/milking-consistency/scraping/ventilation) are implemented; serviced assets also act every Night without a rule, scoped to a linked herd when one is set. Irrigation timers keep their legacy behaviour; rules without an installed asset stay `no_execution_seam`. Milk itself is never minted: the milker stamps the milking clock and satisfies the parlor gate, and collection still enforces withdrawal/SCC/grade. All nine asset kinds now have Night effects: irrigation controllers tune tracked pivots, dryer controllers move stored wet grain toward safe moisture with an energy bill, yard cameras cut theft losses, and generator transfer keeps standby power. See `lat.md/scheduler.md#Capital automation`. This is the Layer-B capital layer; the free Layer-A Night rules are unchanged.


## Gap

Automation currently has **two halves, only one of which does anything**. The free rule surface is real: `AUTOMATION_RULE_KINDS = ['irrigation_timer','frost_heater','auto_feeder','security','overnight_work_continuation']`, held as bounded `AutomationRuleState` records in `advanced-systems-state.ts` and added via `set_automation`. But `runNightAutomations` (`lat.md/scheduler.md#Standing night automations`, `src/farmbench/engine/automation.ts`) executes **only** `irrigation_timer` (proposing an `irrigate_run` work order when soil moisture is below the trigger); every other kind returns `no_execution_seam`. Execution is Night-only, and these are standing settings rather than equipment.

What is missing is the **capital layer**: no purchased automation asset, no purchase cost, no maintenance, no power dependency, no labour displacement, and no honest statement of what automation still needs humans for. That is the part this proposal adds; see "Two layers" below so the free rules are not replaced or double-counted.

The user's requirement: *"it shouldn't be something they just by default have, it should be an expensive/late-stage upgrade.. a basic chicken coop shouldn't be automated but a multi-million dollar building should have some forms of automation built in, but then a robotic milker probably still also needs farm hands to attach the udder milkers."*

## Why this matters for the benchmark

Automation is a genuine strategic decision: spend capital now to buy consistency, night-time response, and labour savings later — or stay manual and keep cash. A good agent should recognize when scale justifies it and when it is a money pit. A benchmark where automation is free or automatic cannot test that.

## Proposal

### Two layers, kept distinct

- **Layer A — free standing Night rules** (`AutomationRuleState` + `set_automation`): retained as-is. They express an *intent* ("water when dry", "keep working overnight") and cost no capital. Where an intent has no equipment behind it, it stays a cheap best-effort rule or remains a documented `no_execution_seam` placeholder.
- **Layer B — purchased automation assets** (new seam below): physical equipment with capital, maintenance, power, labour substitution, and failure modes. Installing an asset is what turns a Layer-A intent into reliable execution — e.g. an installed `auto_feeder` lets the existing `auto_feeder` rule act through real ration/feed effects instead of recording a placeholder.
- Rule of thumb: an intent without equipment may propose work but cannot guarantee consistency; equipment without an enabled rule does nothing. Both are required for the strong effect.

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

- `canInstallAutomation(state, kind, target): { ok } | { reason }` gates on linked infrastructure, enterprise scale, and available capital/credit. Map each existing Layer-A kind to its asset: `irrigation_timer`→pivot/pump controls, `frost_heater`→cold-protection equipment, `auto_feeder`→feedyard/TMR automation, `security`→yard cameras/alarms, `overnight_work_continuation`→lights/auto-transfer (and only where a real task can run). New kinds follow the same pattern. Examples:
  - `robotic_milker` requires a dairy herd of N head and a qualifying freestall/confinement building (`HOUSING_KINDS`, `lat.md/livestock-systems.md#Housing and grazing`) — not a backyard cow.
  - `auto_feeder` requires a confinement/freestall setup; free-range/pasture systems cannot use it.
  - A **basic chicken coop must not be automatable**: small-scale housing fails the scale gate, so even `egg_collector`/`ventilation_controller` are unavailable until a real layer house is built. This is the concrete form of "expensive/late-stage".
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

- `lat.md/scheduler.md#Standing night automations`, `src/farmbench/engine/automation.ts`, and `advanced-systems-state.ts#AUTOMATION_RULE_KINDS`/`AutomationRuleState` — the existing Layer-A rule surface, its executor, and its explicit `no_execution_seam` placeholder reason.
- `lat.md/engine-support.md#Effects and commands` — auditable `PostEffect`/`CommandPlan` plumbing.
- `lat.md/machinery-labor.md` — `applyMachineWear`, `upkeepDebtByCategory`, `assetDebtHaircutPct`, `loadedWageCentsPerHour`, `phaseCapacity`.
- `lat.md/enterprise-economics.md#Upkeep, insurance, and lending` — `applyUpkeepDeferredAccrual`.
- `lat.md/livestock-systems.md#Nutrition and growth` — `thermalBandsForDay`, `heatIntakeFactor`, `assessBunkSpace`, ration evaluation.
- `lat.md/livestock.md#Dairy and processing` — `dairyTankTick`, `lactationCurveFraction`, `milkSccDiscountFactor`.
- `lat.md/events-markets.md#Events` and `weather.ts` — `power_outage` event kind already exists (`src/farmbench/engine/weather.ts` event list).

## Implementation guide

### Where to start

- Read `lat.md/scheduler.md#Standing night automations`, `lat.md/machinery-labor.md` (Machinery wear, Inputs and upkeep), `lat.md/livestock-systems.md#Nutrition and growth`, and `lat.md/livestock.md#Dairy and processing`.
- `src/farmbench/engine/state/advanced-systems-state.ts` — `AUTOMATION_RULE_KINDS`, `AutomationRuleState`, `AutomationState`.
- `src/farmbench/engine/automation.ts#runNightAutomations` — the only executor today.
- `src/farmbench/engine/effects.ts` / `commands.ts` — auditable postings.
- `src/farmbench/engine/housing.ts` (`HOUSING_KINDS`, capacity), `src/farmbench/engine/upkeep.ts`, `src/farmbench/engine/machinery.ts`.
- In `lat.md/` this is `lat.md/engine-support.md#Effects and commands` and `lat.md/livestock-systems.md#Housing and grazing`.

### Build sequence

1. Add an `automationAssets` seam (new module re-exported from the state hub) holding installed assets; keep `AutomationState.rules` as Layer A.
2. Add a catalog table for asset kinds (capital, maintenance, kWh/day, hours saved vs still required, consistency, eligibility) with `SOURCE_REGISTER` coverage.
3. Implement `canInstallAutomation(state, kind, target)` against `HOUSING_KINDS`, scale thresholds, and capital/credit.
4. Replace `no_execution_seam` per kind with real executors that require an installed asset; post through `effects.ts`/`commands.ts`. Keep unimplemented kinds as placeholders.
5. Add intraday hooks in the owning phase systems where timing matters (feeding/milking/ventilation), leaving slow rules on Night.
6. Wire power dependency (see `infrastructure-and-utilities.md`) and upkeep debt to disable/degrade assets.
7. Add `buy_automation`, `service_automation`, `get_automation_status`; extend `set_automation` to bind a rule to an asset.
8. Add invariant checks and cap the installed-asset list.

### Implementation considerations

- **Two layers, no double count:** a Layer-A rule with no asset must stay a cheap intent; the strong effect requires both asset and enabled rule. Do not remove the existing `irrigation_timer` behaviour.
- **No free labour:** every livestock automation must keep `labourHoursStillRequiredPerDay > 0`; a robotic milker still books hands. Maintenance + power are recurring costs posted to the ledger.
- **Scale gate is the point:** a basic coop must fail eligibility; large confinement comes with baseline assets at construction time (attach on `create_housing`/structure build) while retrofits cost a premium.
- **Failure realism:** outage and maintenance debt must disable/degrade assets (and hurt cold chain/milking), or the upgrade is an unpriced win.
- **Determinism + golden:** standard runs with no assets must be byte-identical; new automation failure/consistency draws use a dedicated stream and are addressed by asset id.
- **Tool surface:** `set_automation` has schema fallbacks (`ALL_TOOL_ARG_KEYS`); extend those deliberately.

### Test hooks

- Unit: eligibility fails below scale and for basic housing; meter costs post; asset degrades with upkeep debt.
- Integration: `auto_feeder`/`robotic_milker` produce the same effect as the equivalent manual work order but book residual labour; outage stops output and harms tank temperature.
- Golden: no-asset run unchanged; exploit suite shows automation cannot manufacture profit.

## Neutrality, determinism, and tests

- **Neutral scoring:** automation earns no score by existing. It changes NAV only through capital spent, maintenance/power/credit costs, labour saved, and outcome consistency. `runAdvancedSystemsExploitChecks` must confirm neutrality.
- **No free lunch:** enforce `labourHoursStillRequiredPerDay > 0` for livestock automation, require power/maintenance, and price retrofits so a naive early purchase lowers NAV.
- **Determinism:** automation outcomes and failures draw from a dedicated stream (`automation`), addressed by seed/day/asset id; condition/wear is deterministic.
- **Invariants:** an enabled rule must have an installed, serviced asset; `linkedAssetId` exists; costs are non-negative safe integers; automation debt is bounded; no `no_execution_seam` for implemented kinds.
- **Tests:** automation is uneconomic below the scale gate and beneficial above it; robotic milker still books hands; outage disables assets and hurts cold chain/milking; maintenance debt degrades output; night executor produces the same effects as the manual work order; dual-basis NAV reconciles; exploit bots cannot profit from free automation.
