# Stage 1: Identity and profile

## Auditor stance

Persona: analysis seed `farmbench-audit-049-deer` (recorded only, not executed), ruleset `standard`, opening scenario = planted host field with cash and no wildlife seam, horizon 365 days / M-A-E-N phases. **Stage verdict: Partially functional.** Evidence class: source-verified unless noted. Runtime behavior not re-probed.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| `deer` profile | `WILDLIFE_PROFILES.deer` (`wildlife.ts:28-37`) | source-verified | present: Deer, host crops corn/soybean/alfalfa/wheat, peak 210, spread 150, window 0-365, damage 0.045/animal-day — matches prompt |
| Damage cap | `MAX_WILDLIFE_DAMAGE_SHARE` (`wildlife.ts:147`) | source-verified | 0.18, not prompt's 0.4 (WLD-deer-01) |
| Crop value | `WILDLIFE_CROP_VALUE_CENTS_PER_ACRE` (`wildlife.ts:150`) | source-verified | 100,000c/acre matches prompt |
| Observation caps | 12 (`wildlife.ts:135`), 30 days (`:141`), 4 controls (`:132`) | source-verified | module constants + state age filters, not state-derived (WLD-deer-06) |
| Controls targeting deer | `WILDLIFE_CONTROLS` (`wildlife.ts:89-126`) | source-verified | deer_fence 5200c/ac, eff 0.78, 365 d, habituation 0; repellent 900c/ac, eff 0.38, 30 d, habituation 0.009 |

## Complete trace (all gates)

| Gate | Evidence |
|---|---|
| Exposed | `wildlifeToolEntries` (`tools/registry/wildlife.ts:24`) declares exactly three entries: `scout_wildlife` (91.1, `field_work`, M/A/E), `install_wildlife_control` (91.2, M/A/E), `get_wildlife_status` (91.3, phase `*`, readOnly). Assembled once into `TOOL_REGISTRY` (`tools/registry.ts:578`), unique names asserted at `:635-644`; `providerVisibleTools` (`:736`) hides only placeholders — none of these are placeholders. No shadow registration. |
| Reachable | `availableToolsForState` (`tools/registry.ts:714`) filters by phase, `available`, `prerequisite`, `LIVESTOCK_ONLY_TOOLS`; none of the three declare gates, so install/scout are callable in M/A/E and status in all phases. Aliases `noiseMultiplier`/`noise_multiplier` exist (`input-schema-fallbacks.ts:95-96`); `normalizeToolArgKeys` at `registry-types.ts:325`. Real prerequisites: valid field id, cash for paid tools. |
| Executed | Dispatcher `invokeTool` (`runner/dispatcher.ts:835`) → `invokeToolCore` (`:918`) → `validateToolArgs` (`tool-validation.ts:39`) → inline handlers (`tools/registry/wildlife.ts:34,110,150`). Handlers mutate state synchronously; no work order/Night path is needed for scout or install. |
| Effective | Scout writes `field.wildlife.observations` (`wildlife.ts:668-707`) and posts a debit/credit pair (`tools/registry/wildlife.ts:73-85`); install writes `field.wildlife.controls` and posts cost (`wildlife.ts:619-651`). Damage reaches persisted truth via `wildlifeFieldFactor` (`:430`) → `fieldPestQuality(..., wildlifeFactor, ...)` (`agronomy.ts:571,590,1171`) → `pestQuality: pestQ` (`:1516`). |
| Observable/recoverable | `get_wildlife_status` (`tools/registry/wildlife.ts:150-198`) publishes observed pressure, age, staleness, controls, thresholds and net benefit. `wildlifeAlerts` (`wildlife.ts:710-758`) emits species, pressure, severity and enabling tool. Rejections: `UNKNOWN_FIELD`, `UNKNOWN_PRODUCT`, `DUPLICATE_CONTROL`, `RECORD_CAP_EXCEEDED`, `INSUFFICIENT_FUNDS`, `BELOW_ECONOMIC_THRESHOLD`. |
| Settled/durable | Both paid tools call `postLedgerEntry` and derive `finance.cashCents` from `accountBalanceCents(ledger,'cash')`. `field.wildlife` is a persisted seam (`field-state.ts:223,361`). `runTick` (`tick.ts:80`) contains no wildlife-specific clearing; runtime survival across a tick was not probed. |
| Repeatable/economical | Pressure is stream-addressed (`wildlife.ts:203-222`); controls decay by day (`:262-281`). Repeat-season determinism follows from source; no fixed-seed run executed. |

## Stage-specific trace

`WILDLIFE_PROFILES.deer` at `wildlife.ts:28-37`; `WILDLIFE_IDS` (`:84-86`) fixes the draw order; `isWildlifeId` (`:153`) validates observation keys. The profile is the authority for host crops, peak/spread, vulnerability window and damage per animal-day.

## Stage findings and fixes

WLD-deer-01 (Medium, cap), WLD-deer-06 (Low, cap wording). Full fixes/regressions in `findings-and-fixes.md`.

## Positive / negative regression scenarios

- Positive: a planted `corn` field at day 210 yields the seeded deer pressure and the documented damage path.
- Negative: a fallow field or day 300+ out-of-band deer window returns factor 1 and an all-zero observation.
- Probe status: **not run** (no dispatcher authorization); all conclusions source-derived.
