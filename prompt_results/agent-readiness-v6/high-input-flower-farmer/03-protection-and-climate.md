# Stage 3 — Protection and climate (capital structure, frost buffer, tuned vent/heat/closed climate, energy)

**Stage verdict: fully functional.**

Recorded frame: seed `1` (not exercised), `realism_v1`, opening `F-001` 40 acres / `10_000_000` cents, horizon 365 days. Evidence classes are **source-verified**. Runtime behavior was **not re-probed**.

## Complete trace

| Gate | Current reality | Source symbol | Evidence class |
|---|---|---|---|
| Exposed | `build_protected_structure` (order 144, `field_work`, M/A/E) and `manage_greenhouse` (order 110.1, `field_work`, M/A/E) are single provider-visible entries. `build_protected_structure` inputSchema admits `fieldId/field_id`, `kind/structureKind`; `manage_greenhouse` handler admits `action=enable|disable|service|climate|scout|beneficials|status` with `mode=vent|heat|closed`, `setpointC`, `targetHumidityPct`, `fieldId/field_id`. | `tools/registry/crop-animal-expansion.ts` (`build_protected_structure`); `tools/registry/greenhouse.ts#greenhouseToolEntries` (40–285); `tools/registry/structures.ts` (`flower_cooler` branch, separate stage) | source-verified |
| Reachable | No hidden domain prerequisite: a structure can be built on an open field with sufficient cash, not a fish pond/energy site, and not already protected. Climate `enable` requires an installed protected structure; `climate`/`service` require an enabled controller with the right fault state. | `engine/protected-cultivation.ts#buildProtectedStructure` (210–290); `engine/greenhouse-climate.ts#enableGreenhouseClimate`, `#setGreenhouseClimate` | source-verified |
| Executed | Dispatcher normalize→validate→`invokeTool`; handler calls engine builder/setter directly. `setGreenhouseClimate` stores mode/setpoint/humidity; `advanceGreenhouseNight` and `advanceProtectedNight` run on Night from the system composer. | `runner/dispatcher.ts#invokeTool`; `engine/greenhouse-climate.ts#advanceGreenhouseNight` (426); `engine/protected-cultivation.ts#advanceProtectedNight` (293); `engine/labor-system.ts#createLaborSystem` / system assembly | source-verified |
| Effective | `PROTECTED_STRUCTURES` publishes greenhouse (6,000,000¢ capital/ac covered, 1.35 yield multiplier, 900¢/night energy, +4 °C frost buffer), high_tunnel, nursery, cold_frame. `protectedYieldFactor` raises field quality and is clamped into `physicalQuality`; `frostBufferC` and `frostAdjustedForecastMinC` feed `evaluateCropKillGates`; `greenhouseDiseaseFactor` shapes nightly disease pressure; climate mode alters degree-hours/humidity and fault risk. | `engine/protected-cultivation.ts#PROTECTED_STRUCTURES`, `#protectedYieldFactor`, `#frostBufferC` (84–132); `engine/crop-kill-gates.ts#evaluateCropKillGates` (196–206); `engine/greenhouse-climate.ts#greenhouseDiseaseFactor` (209), `#advanceGreenhouseNight` | source-verified |
| Observable/recoverable | `manage_greenhouse action=status` publishes covered acres, mode, setpointC, humidity, target humidity, degree-hours, sticky count, beneficial releases, fault, disease factor and `nextTool` (`service` on fault, `beneficials` on sticky threshold, else `climate`). Alerts from `greenhouseAlerts`. Fault recovery is `manage_greenhouse action=service` with a posted cost. | `greenhouse.ts` (215–277); `engine/greenhouse-climate.ts#greenhouseAlerts`, `#serviceGreenhouseClimate` | source-verified |
| Settled/durable | Build posts a balanced `equipment` debit / `cash` credit and appends a NAV-bearing structure with `resaleValueCents = costCents` plus `extendedSystems.protectedStructures`; NAV prices `state.structures` through `structureNavBasisCents` (no ledger `equipment` double count in NAV). Nightly energy posts `utilities` debit / `cash` credit. `assertGreenhouseState` validates bounded climate state from the invariant hub. | `protected-cultivation.ts#buildProtectedStructure` (241–288), `#advanceProtectedNight` (302–318); `engine/scoring.ts` (790–796); `engine/state/invariants-extra.ts#assertGreenhouseState` (1132), `state/invariants.ts` (205) | source-verified |
| Repeatable/economical | One structure per field (`ALREADY_PROTECTED`), capped at `MAX_PROTECTED_STRUCTURES` 20; nightly energy is a bounded per-structure charge; layer-6/10 m and opt-in seams do not alter default path. | `protected-cultivation.ts#hasProtectedStructure`, `#MAX_PROTECTED_STRUCTURES`, `#advanceProtectedNight` | source-verified |

## Evidence matrix

| Claim | Class | Source | Verdict |
|---|---|---|---|
| Exactly one build entry and one greenhouse entry | source-verified | `crop-animal-expansion.ts` (144), `greenhouse.ts#greenhouseToolEntries` | Pass |
| Capital becomes a NAV-bearing structure and posts once | source-verified | `protected-cultivation.ts#buildProtectedStructure`; `scoring.ts` (790) | Pass |
| `frostBufferC` feeds the live frost-kill gate | source-verified | `agronomy.ts` (1874–1876); `crop-kill-gates.ts` (196–206) | Pass |
| Nightly energy posts a balanced entry | source-verified | `protected-cultivation.ts#advanceProtectedNight` | Pass |
| `enable` + `climate` vent/heat/closed mutate live state | source-verified | `greenhouse.ts` (60–111), `greenhouse-climate.ts#setGreenhouseClimate` | Pass |
| Humidity drift and fault recovery are live | source-verified | `greenhouse-climate.ts#advanceGreenhouseNight`, `#serviceGreenhouseClimate`; `greenhouse.ts` status | Pass |
| Flower climate is generically weighted by the heat group, not a distinct flower structure climate | source-verified | `crop-zones.ts#floweringHeatGroup`; refined in `FL-01` (grade path) | Partial |

## Findings touching this stage

None at this stage. The prompt's `AUD-02` is resolved in current source (`FLOWERING_HEAT_RULES` flower keys + `floweringHeatGroup`), and its residual grade-path gap is `FL-01` (stage 5).

## Notes on excluded claims

- `get_climate` is the multi-year climate-regime read, not the greenhouse controller; see `FL-03` (stage 1).
- `lat.md` says protected multipliers are clamped into `physicalQuality`; confirmed through `agronomy.ts`/`phenology.ts` consumers. No `RangeError` path is reachable from a cropped protected flower field on current source.
- Worker/labour creation (`createLaborSystem`) is in scope only as premium-cut labour cost (stage 8), not as a separate enterprise here.
