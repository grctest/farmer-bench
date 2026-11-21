# Event lifecycle

**Verdict: UNGUARDED** — the event system is live, but the extreme packs and compound-disaster campaigns the lens depends on are inert.

Design intent: `lat.md/events-markets#Markets and risks#Events` documents `rollEvents`, `stageForTick`, `isEventActive`, `scoreEventResponse` and `createEventSystem`, with calibrated return intervals and opt-in extreme packs for derecho, flood, drought, heat dome, hail, frost, freeze and blizzard in `CALIBRATED_EXTREMES`/`extremeEnabled`. `lat.md/weather#Weather and climate#Climate regimes` documents `COMPOUND_DISASTER_CAMPAIGNS`, `compoundDisasterSchedule` and `activeCompoundDisasters`.

## What the code does

- `createEventSystem` (`src/farmbench/engine/events.ts:75`) rolls only the ids present in the loaded events catalog, with `uniform(seed,'events',day,phase-coordinate,0)` against a catalog `annual_probability × shockFrequencyMultiplier` converted to a per-tick rate (`:84-108`). The shipped catalog (`src/farmbench/catalog/data/events/events.json`) contains 27 ids including `drought`, `flood`, `hail`, `fire`, `heat_wave`, `winter_storm`, but **no** `derecho`, `major_flood`, `severe_drought`, `heat_dome`, `severe_hail`, `late_spring_frost`, `early_autumn_freeze` or `blizzard`.
- `CALIBRATED_EXTREMES` (`src/farmbench/engine/calibrated-weather.ts:232`) defines exactly those 8 missing extremes; `extremeEnabled` (`:320`) is a pure `array.includes` check. **Neither has any caller in `src/`** (grep: definition lines only). There is no `enabledExtremePack` field in `runConfig`, settings or state.
- `COMPOUND_DISASTER_CAMPAIGNS` / `compoundDisasterSchedule` / `activeCompoundDisasters` (`src/farmbench/engine/weather.ts:1000`, `:1065`, `:1098`) resolve two scripted campaigns into shock windows, but **none has a caller in `src/`** — they are never scheduled into a run.
- `rollEvents` (`src/farmbench/engine/events.ts:50`) is a separate helper with a hardcoded 4-entry `EVENT_CATALOG` (`drought`, `frost`, `breakdown`, `price_spike`) and no callers in `src/`.
- `isEventActive` (`:21`) is live: agronomy (drought/frost/flood/hail at `src/farmbench/engine/agronomy.ts:416,421,663,668`), livestock, market-system, field-work and spatial grid-tick use it. `stageForTick` (`:303`) has **no callers**; the `get_events` tool instead uses `eventStage` (`src/farmbench/engine/events-breadth.ts:64`) for retroactive stage labels.
- Notice timing: `createEventSystem` posts `EVENT_<ID>` notices **only when the event is triggered** (`events.ts:227-236`), i.e. at onset. `eventStage` computes a reveal 25% of duration before onset, but no notice or observation is emitted at that reveal tick. No enabling tool is attached: `noticeEnablingTool` (`src/farmbench/engine/observe.ts:1583`) has cases for automation/orders/machinery/elevator only, not `EVENT_*`.
- Scenario structure: `STRESS_SCENARIO_PACKS` (`src/farmbench/runner/scenario-library.ts:196`) and `SCENARIO_FAMILIES` (`:223`) are reporting labels. `S-W3 Derecho` (`:237-241`) points at `paired-survivalist-stress`, which only changes capital/shock frequency/observability via `difficulty.ts#DIFFICULTY_TIER_CONFIGS` — it does not schedule a derecho. Supply shocks and competitors are wired only under `realism_v1` (`src/farmbench/engine/systems.ts:74-93`), not in a standard extreme run.

## Runtime evidence (seed 1, 365 days)

From `probe1-events.ts` / `probe2-incidents.ts`:

- Pure helpers respond as documented: `CALIBRATED_EXTREMES` ids = `derecho, major_flood, severe_drought, heat_dome, severe_hail, late_spring_frost, early_autumn_freeze, blizzard`; `extremeEnabled('derecho', []) = false`, `extremeEnabled('derecho',['derecho']) = true`; `compoundDisasterSchedule('derecho_recovery',1)` returns four windows (derecho, power_outage, flood, price_spike); `activeCompoundDisasters(...)` filters correctly. None of this appears in a run.
- Over the full year the run recorded **exactly 2 events**: `forage_failure` on day 22 and `breakdown` on day 201. Notice codes seen: `EVENT_FORAGE_FAILURE`, `EVENT_BREAKDOWN`. **No extreme id and no compound step ever fired.**
- `get_events` / `get_events_summary` (`src/farmbench/tools/registry/events.ts:18,74`) do return staged/magnitude rows via `summarizeEventBreadth` (`events-breadth.ts:139`), so disclosed facts are readable — but only after onset.

## Notices / actions / score effects

- Notices: `EVENT_<ID>` high/medium severity at onset only; also surfaced as observation alerts by `buildObservation` (`observe.ts:711-722`) with name + severity + expiry, no magnitude and no enabling tool.
- Actions available to the agent: `get_events`, `get_events_summary`, `manage_work_windows`, `open_incident`, `claim_disaster_aid`, `report_crop_loss` — but event alerts name none of them.
- Score effect: none from event presence or staging (see [scoring.md](scoring.md)).

## Classification and agent-readiness-v2 relevance

- **Unguarded**: the prompt's "extreme packs enabled / compound-disaster pack" cannot actually be staged through any public configuration; only baseline catalog hazards fire.
- v2 records the observability half of this in `risk-first-insurance-farmer/stage-1-orientation.md` (event alerts lack enabling tools) and `stage-4-incident-response.md` (no simulation event opens an incident). This audit adds the stronger, uncited fact that the extreme and compound helpers are entirely unwired, and that `stageForTick`/`rollEvents` are dead.
- `lat.md/events-markets#Markets and risks#Events` and `lat.md/weather#Weather and climate#Climate regimes` describe these helpers as integrated; the docs overstate implemented state.
