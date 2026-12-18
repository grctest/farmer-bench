# Stage 6 - Quality of service and enabling-tool gates

Fixed parameters: seed `farmbench-audit-baling-01`, ruleset `realism_v1`, opening `standard`, horizon 365 days / 1,460 ticks. No runtime probe; runtime behaviour **not re-probed**.

## Verdict

**Pass with gap.** Hay curing, swath moisture and wet-baling spoilage remain live farmer-owned gates; hiring a crew neither waives nor satisfies them, and no caller-supplied hay-quality label exists on the hire to override persisted weather/crop state. The gap is that the hire is entirely indifferent to those gates (it accepts a bare field or a soaked windrow) while its result and alert point the agent at `manage_forage` - a path the hired crew cannot operate (BAL-08).

## Evidence matrix

| Gate | Public tool/action and exact schema | Registration and availability predicate | Handler | Engine mutation | Scheduler/Night caller | Persisted state and invariants | Observation/alert | Ledger/NAV settlement | Exact source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|
| Exposed | `hire_contractor`, `manage_forage` | order 72 `M/A/E` / order 24.85 `M/A/E` | both handlers | - | - | - | forage block in observation | - | `src/farmbench/tools/registry-work-order-forage.ts#forageToolEntries` | source-verified |
| Reachable | `manage_forage action:schedule operation:bale_forage` | requires a live windrow | `forageToolEntries` | creates a work order | scheduler completion | windrow state | observation windrows | - | `#applyForageWorkOrderCompletion` | source-verified |
| Executed | owned bale order | needs an activated baler + operator | scheduler | mints a forage lot | `advanceForageNight` | `extendedSystems.forage` | `forageAlerts` | storage cost | `src/farmbench/engine/forage.ts#baleForage` | source-verified |
| Effective | wet/curing gate | `moisturePct >= WET_BALING_SEVERE_MOISTURE_PCT` refused; rain lowers quality; wet bales carry combustion risk | - | moisture/quality persisted | Night spoilage | lot `moisturePct`, `qualityPct`, `combustionRiskPct` | status bands | loss postings | `#cureWindrowDay` / `#baleForage` | source-verified |
| Observable | - | - | - | - | - | - | `projectForageWindrows` in `Observation.forage.windrows` | - | `src/farmbench/engine/observe.ts` lines 568-595 | source-verified |
| Recoverable | hire refusal/alert | - | - | - | - | - | baling alert names `manage_forage`, `get_contractor_market`, `cancel_contractor_booking` | - | `src/farmbench/engine/observe-alerts.ts#contractorBookingAlerts` | source-verified |

## Trace

### 1. The farmer-owned quality chain is live

- Mowing opens a windrow with cut moisture from humidity (`forage.ts` lines 470-525).
- Each Night cures the windrow: drying from mean temperature and humidity, +9 moisture points per rain day, -6 quality per rain hit, -1 while above 30% moisture (`cureWindrowDay`, lines 570-597; `advanceForageNight`, lines 773-791).
- Baling refuses severe moisture (`WET_BALING_SEVERE_MOISTURE_PCT`, from the alfalfa handling profile, lines 150-152; gate at 1015-1022), refuses a non-ready windrow unless salvageable, applies a moisture-based price factor and a salvage factor (`1045-1076`), and stamps a combustion risk for wet-but-admitted bales (`1120-1131`).
- Stored wet bales keep heating and can burn at Night on an isolated stream (`advanceForageNight` lines 824-849; `FORAGE_COMBUSTION_MAX_LOSS_SHARE = 0.2`).
- The observation publishes each windrow's status, moisture band, quality and bale-window estimate (`observe.ts` lines 568-595).

### 2. The hire cannot waive or clear them

`hire_contractor` with `service:'baling'` never imports or calls any forage function; the baling branch leaves `next` untouched (`hire-contractor.ts` lines 861-1210) and the booked settlement returns early for `recorded_only` (`coop-system.ts` lines 994-1000). There is no argument for hay quality, bale moisture or a curing waiver, so a caller label cannot override persisted state. That is the honest side of the recorded-only design.

### 3. The gap

- The hire accepts any existing field: it does not require a windrow, a ready status, or balable residue. The real owned paths do: `manage_forage` requires a windrow (`registry-work-order-forage.ts` lines 124-210) and `start_work_order` for `bale_straw` requires `residueKgHa >= MIN_BALE_RESIDUE_KG_HA` (`registry-work-orders.ts` lines 1167-1181).
- The result's `nextEnablingTool` is `manage_forage` (`hire-contractor.ts` lines 694-699; `contractor-capacity.ts` lines 54-70) and the booking alert says "use manage_forage to cure and bale the windrow" (`observe-alerts.ts` lines 2937-2941). But `manage_forage` creates an ordinary work order that must be activated with an owned baler and an operator (`registry-work-order-forage.ts` lines 211-224; `registry-work-orders.ts#activateCropWorkOrderCore` lines 2656-2731); the booked contractor crew-days are not a machine or an operator and never enter `capacityResourcesForState` (Stage 8). The named remedy therefore does not follow from the hire.
- No moisture/quality fact is echoed in the hire result, so an agent cannot tell a ready windrow from a rain-soaked one at hire time.

Recorded as BAL-08.

## Findings

- BAL-08 (Medium) - hire has no windrow/residue/curing gate or moisture disclosure, and its enabling-tool hint is not a path the crew can perform.

## Not re-probed

The owned baling quality chain is read from source; no bale was executed. The contractor path's indifference is proven by the absence of any forage reference in its handler, not by a runtime observation.
