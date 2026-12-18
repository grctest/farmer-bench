# Stage 1 - Orientation

Lens: declared drought raises per-head water demand while withering pasture; the
agent must see the drought, the demand, the pasture state and the aid window
before mortality. Static re-audit: docs and source only, no runtime probe.

## What works (source-verified)

- Active drought is readable from `get_events` (raw list and `action=summary`
  with stage/magnitude, `src/farmbench/tools/registry/events.ts` lines 45-97)
  and from `get_climate` (regime, history, definition,
  `src/farmbench/tools/registry/advanced-systems.ts` lines 2881-2912).
  `src/farmbench/engine/events.ts#droughtActiveForState` lines 471-479 is the
  event-or-regime predicate the livestock tick uses
  (`src/farmbench/engine/livestock.ts` line 403).
- The observation publishes the climate regime kind
  (`src/farmbench/engine/observe.ts` lines 3100-3110) and, per herd,
  `droughtForageFactor` computed from the resolved predicate
  (`src/farmbench/engine/observe-views.ts` lines 4299-4301).
- Feed/water reserves, reserve quality and cover days are on `get_herd_status`
  (`src/farmbench/tools/registry/foundation.ts` lines 384-393), with paddock
  rest/residual/parasite state and pasture stocking in the observation
  (`observe-views.ts` lines 1039-1092).
- `get_disaster_aid_status` delegates to
  `src/farmbench/engine/disaster-aid.ts#disasterAidStatus` (lines 272-339), and
  `observation.disaster` projects every active forage event with filing state,
  missing documents, notice clock and the shared recovery ledger
  (`src/farmbench/engine/disaster-recovery-view.ts` lines 136-232).

## Gaps for an agent

- **The herd tool disagrees with settlement about drought** (High, carried H1):
  `get_herd_status` computes `droughtForageFactor` from
  `state.climate?.regime?.kind === 'drought'` only (`foundation.ts` lines
  694-696), so a declared drought event in a normal regime reads as no drought
  while the tick charges 1.5x water and 10% pasture.
- **The documented severe drought is inert** (High, new H2):
  `severe_drought` is in the event catalog and calibration metadata but no
  engine gate consumes it.
- **No resolved drought card**: no surface publishes
  `droughtNow = { active, source, severity, waterNeedMultiplier }`. The agent
  must join `get_events`, `get_climate`, `get_herd_status`, `get_water_status`,
  `manage_pasture status` and `get_disaster_aid_status`, and several of those
  disagree (Low, folds into M2).
- **The focused aid tool is empty before filing**: `get_disaster_aid_status`
  drops active eligible events until documents are already filed, and its
  `kind` argument is not advertised so it always reports feed (Medium, new M3).
- **`get_extreme_outlook` crashes on `eventId=drought`** (Medium, new M7),
  because the calibrated extreme is named `severe_drought`.

## Verdict

**Exposed but inconsistent.** The drought state is discoverable, but the
readouts that matter for preparation do not share one authority.
