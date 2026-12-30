# 5. Effect on persisted state

## Scope

`applyAutomationEffect` → `autoMilking` stamps `missedMilkings: 0`,
`lastMilkDay`, `lastMilkYear` and mints no milk lot; milk is produced through
the separate gated `collect` path; the effect must mutate real herd state or be
honestly reported as stamp-only.

## Stage verdict

**Partial (source-verified).** The branch mutates real herd state and honestly
advertises itself as stamp-only, and the dry/zero-head caveat in the prompt is
no longer true. However, the stamp is overwritten by the same-Night livestock
tick for any herd with `milkingsToday` defined (i.e. any herd that has ever been
collected), so it does not protect yield in a normal dairy season (F-01).

## Evidence matrix

| Check | Source | Evidence class | Result |
|---|---|---|---|
| `robotic_milker` branch exists | `automation-effects.ts#applyAutomationEffect` case | source-verified | Pass |
| Stamps only three fields | `automation-effects.ts#autoMilking` | source-verified | Pass (`missedMilkings`, `lastMilkDay`, `lastMilkYear`) |
| Mints no milk lot | `autoMilking` returns changed `livestock` only | source-verified | Pass |
| Dry/zero-head filtered | `automation-effects.ts#milkableDairyHerd` | source-verified | Pass (prompt caveat stale) |
| No-op when nothing milkable | `dairy.length === 0` → `{ state, notes: [] }` | source-verified | Pass |
| Downstream yield read | `livestock-tick-helpers.ts#productUnitsPerHead` → `dairy-operations.ts#missedMilkingFactor` | source-verified | **Partial — overwritten (F-01)** |
| Milk lot authority | `tools/livestock/registry-livestock.ts#collectLivestock` | source-verified | Pass (gated collect, not the robot) |
| Honest stamp-only disclosure | `get_automation_status` `milkingEffect` + note text | source-verified | Pass |

## Full trace

- **Public tool/action**: none directly — the effect runs from
  `runNightAutomations`; milk is collected by `manage_livestock action:collect`.
- **Exact schema**: `AutomationAssetKind = 'robotic_milker'`; the collect gate
  reads `assetForRule(state, 'set_milking', herd.id)`.
- **Registration / availability predicate**: the asset must exist, have
  `conditionPct > 0`, be bound by an enabled `set_milking` rule, and have power
  (stage 7).
- **Handler / engine mutation**: `automation-effects.ts#autoMilking`:
  - `scopedHerds(state, linkedId, milkableDairyHerd)` filters to
    `speciesId === 'dairy_cow'`, `head > 0`, and
    `!dairyDryOffDue(lactationDay)`. `dairyDryOffDue` is true at day 245 of a
    305-day lactation.
  - If no herd remains, returns the input state and `notes: []` (no wear).
  - Selects herds whose `missedMilkings !== 0`, `lastMilkDay !== clock.day` or
    `lastMilkYear !== clock.yearIndex`.
  - Rewrites those herds with `missedMilkings: 0`, `lastMilkDay: clock.day`,
    `lastMilkYear: clock.yearIndex`.
  - Emits `AUTOMATION_MILKING_DONE` stating that it creates no milk lot and that
    `collect` still enforces parlor-or-robot, withdrawal, SCC and tank gates.
- **Same-Night ordering and overwrite (F-01)**:
  - `CANONICAL_SYSTEM_ORDER` runs `scheduler` (index 3) before `livestock`
    (index 5), both in the tick that completes the `night` phase.
  - `autoMilking` stamps `missedMilkings: 0` and `lastMilkDay`.
  - `livestock-tick.ts#advanceHerdForTick` then computes `missed`:
    - if `herd.milkingsToday === undefined`, it uses `lastMilkDay` (so the stamp
      works for a never-collected herd);
    - if `herd.milkingsToday !== undefined` (set by any prior
      `manage_livestock action:collect`, and then reset to `0` each night), it
      computes `sessionsDone` from `herd.lastMilkingOrdinal === todayOrd` and
      sets `missed = milkings - sessionsDone`. The robot never writes
      `lastMilkingOrdinal` or `milkingsToday`, so a day with no manual collect
      yields `missed = milkings` (e.g. 2), overwriting the stamp.
  - The same tick writes `missedMilkings: missed` back onto the herd and passes
    the local `missed` to `productUnitsPerHead`, which multiplies by
    `missedMilkingFactor = max(0, 1 - 0.15 × missed)`.
  - Result: after the first collect, the milker charges condition wear but
    removes no yield penalty.
- **Named downstream read**: `productUnitsPerHead` (via
  `advanceHerdForTick` → `dairyTick`) consumes `missed` for milk yield; the
  observed herd also exposes `missedMilkings` and `lastMilkDay` in the animals
  desk. Milk lots are minted only by `collectLivestock` from the herd's daily
  product bucket.
- **Scheduler / Night caller**: `runNightAutomations` →
  `executeAutomationAsset` → `applyAutomationEffect(state, 'robotic_milker', ...)`.
- **Persisted state / invariants**: `state.livestock[].missedMilkings`,
  `lastMilkDay`, `lastMilkYear`; `invariants-livestock.ts` validates
  non-negative integer missed counts and valid optional dates.
- **Observation / alert**: `AUTOMATION_MILKING_DONE` notice; status
  `milkingEffect` string; `get_automation_status` does not claim milk output.
- **Ledger / NAV settlement**: no ledger posting and no inventory lot from the
  effect. Milk revenue still flows only through the collect/sale path.
- **Exact source symbols**:
  `src/farmbench/engine/automation-effects.ts#applyAutomationEffect`,
  `#autoMilking`, `#milkableDairyHerd`, `#scopedHerds`,
  `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick`,
  `src/farmbench/engine/livestock-tick-helpers.ts#productUnitsPerHead`,
  `src/farmbench/engine/dairy-operations.ts#missedMilkingFactor`,
  `src/farmbench/tools/livestock/registry-livestock.ts#collectLivestock`.
- **Evidence class**: `source-verified`.

## Findings

- **F-01 (High)**: the milking stamp is overwritten by the same-Night livestock
  roll for any herd that has `milkingsToday` defined (any herd that has ever
  been collected). The advertised "stops accruing missed sessions" effect is
  therefore dead for a normal dairy season while condition wear still charges.
- Prompt caveat `RM-03/RM-M1` ("stamps dry and zero-head herds") is **not**
  present in current source: `milkableDairyHerd` rejects both.
- The prompt caveat `RM-02` (stamp-only effect) is confirmed current.

## Regression scenarios

- Positive: a fresh never-collected lactating dairy herd with
  `missedMilkings: 2` and `milkingsToday` undefined is stamped to 0 with
  `lastMilkDay = clock.day`; the next livestock roll keeps `missed === 0`.
- Negative: after one `manage_livestock action:collect` (so `milkingsToday` is
  defined), a no-collect day with a bound, powered, serviced milker must still
  end the Night with `missedMilkings === 0` and yield at full
  `missedMilkingFactor`; today it ends with `missedMilkings === milkings` and
  loses 15% per missed session.
