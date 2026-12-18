# Findings and fixes — compaction-and-trafficability farmer

Ranked from the current source only. Finding IDs preserve the prior audit's
naming where applicable (CT-01/CT-02/CT-03); CT-04/CT-05 are new Low drift items
re-derived from current source. Every claim below is **source-verified** unless
explicitly labelled. No runtime probe was run.

---

## CT-01 (High) — No single shared trafficability gate; drainage reopening ignored by `plant_field` and `start_work_order` booking

**Severity rationale.** The prior audit rated this Medium. It is escalated here
because source re-derivation shows the split is not merely stylistic: the exact
capability the persona buys — tile drainage reopening a saturated field sooner —
is honoured by harvest and dispatch but **refused by planting and by generic
till/spray booking**. That is an advertised, paid capability that is dead on two
of the three field-pass verbs, which meets the High bar ("advertised capability
dead / materially misleading"). Prior severity is retained in the index note.

**What is broken (source-verified).**

1. `src/farmbench/engine/agronomy.ts#createAgronomySystem` L1457–1472 computes
   `soilTrafficable = isTrafficable(soil) || (field.drainage !== undefined &&
   tileReopensField(...))`, then `trafficable = !floodActive && (soilTrafficable
   || field.trafficOverride === true)`, and persists it as `trafficable,` at
   L1562. This is the single writer of `field.trafficable`.
2. `field.trafficable` is read by `tools/registry/field-work.ts#closedWindowBlock`
   L195 (spray/harvest window), `tools/registry-work-order-harvest.ts` L298/L685,
   `engine/scheduler/index.ts#workWindowGateForDispatch` L604 and dispatch guards
   L971/L1249/L1811/L1889, `tools/registry/work-windows.ts#manage_work_windows`
   L48, and `tools/registry/observability.ts` L588/L2395/L2831.
3. **Divergent signal A:** `tools/registry-work-order-planting.ts#createPlantingWorkOrder`
   L886–889 refuses when `(!field.trafficable || soilTrafficabilityReason(field.soil)
   !== 'trafficable') && !trafficOverride`. `soilTrafficabilityReason`
   (`engine/soil.ts` L466–476) knows nothing about `tileReopensField`, so a
   drained/reopened yet still-saturated field is refused by `plant_field` even
   though `field.trafficable === true`.
4. **Divergent signal B:** `tools/registry-work-orders.ts#createOperationWorkOrder`
   L1058–1062 calls `workWindowGateForOrder(state, operation,
   isTrafficable(field.soil) || trafficOverride)` with **no** `activeEvents`/
   `completedTick` options, so `start_work_order operation=till` and
   `spray_field` booking return `TRAFFICABILITY` on a reopened field and omit
   event smoke that spray/harvest's `closedWindowBlock` (L196–200) includes.
5. `tools/registry/observability.ts` publishes `trafficable: field.trafficable`
   (L588) beside `trafficabilityReason: soilTrafficabilityReason(field.soil)`
   (L639) with no deciding input, so an agent can read `trafficable: true` and
   `reason: 'saturated'` for the same field.

**Exact fix.** Add one exported authority in `src/farmbench/engine/soil.ts`
(next to `isTrafficable`/`soilTrafficabilityReason`, L466–486), e.g.

```ts
export function fieldTrafficabilityFor(state: FarmState, field: FieldState): {
  trafficable: boolean;
  code: 'OK' | 'TRAFFICABILITY' | 'FROZEN' | 'SATURATED' | 'FLOODED';
  reason: string;
  enablingTool: string;
  reopenedByTile: boolean;
  flooded: boolean;
  overridden: boolean;
}
```

that computes `floodActive`, `isTrafficable(soil)`, `tileReopensField(...)`,
`soilTrafficabilityReason(soil)` and `trafficOverride` once, and returns the
canonical code plus the deciding input. Then **replace** the raw reads with
calls to it:

- `tools/registry-work-order-planting.ts` L886–889 — use
  `fieldTrafficabilityFor(state, field).trafficable` instead of the second raw
  `soilTrafficabilityReason` check.
- `tools/registry-work-orders.ts` L1058–1062 — pass the shared flag and the
  `{activeEvents: state.events, completedTick: state.clock.ticks}` options to
  `workWindowGateForOrder`.
- `tools/registry/field-work.ts#closedWindowBlock` L193–205,
  `tools/registry-work-order-harvest.ts` L298/L685,
  `engine/scheduler/index.ts#workWindowGateForDispatch` L604 and guards
  L971/L1249/L1811/L1889, `tools/registry/work-windows.ts` L48 — all read the
  shared result.
- `tools/registry/observability.ts` L588/L639 and `get_drainage_risk` L2510 —
  publish `trafficable`, `trafficabilityReason`, `trafficableBecause`, and the
  `reopenedByTile`/`flooded`/`overridden` flags from that one result.
- Keep `agronomy.ts` L1457–1472/L1562 as the writer but have it call the same
  helper so producer and consumers cannot drift.

**Positive regression scenario.** On a saturated-but-not-frozen field, install
tile, advance one Night so the persisted gain/drainage act, then call
`plant_field`, `start_work_order operation=till` and `harvest_field` without
override: all three accept (or queue) using the same shared verdict, and
`get_field_status` reports `trafficable: true` with
`trafficableBecause: 'tile_reopen'` and `reason: 'saturated'`.

**Negative regression scenario.** On a frozen field (`temperatureC < 2`) with a
tile installed, all three verbs still refuse without `trafficOverride`,
`workWindowGateForOrder` returns `TRAFFICABILITY` with `enablingTool:
'manage_work_windows'`/`'get_field_status'` (not `install_tile`, which cannot
thaw), and an active `wildfire_smoke` event closes generic work-order booking as
it already closes spray harvest.

---

## CT-02 (Medium) — `trafficOverride:true` has no capability or variance prerequisite

**What is broken (source-verified).** `trafficOverride` is read at
`tools/registry-work-orders.ts` L830, `tools/registry-work-order-planting.ts`
L672/L886–889, `tools/registry-work-order-harvest.ts` L239/L298, and
`tools/registry/field-work.ts` L191/L687. It is stamped into orders
(`planTillEffect` L449–457; planting L1421/L2153; harvest L162) and priced by
`engine/machinery.ts#weatherWearMultiplier` L199–200 (×1.5 forced on top of 2.5×
mud / 1.6× frozen) and `#terrainFuelUplift` L220–222 (+0.10 forced). No
certification, approval, variance record, logged reason or cash reserve is
required: any caller can force a frozen or saturated pass for the published
wear/fuel price, and the order carries no auditable justification.

**Exact fix.** Gate the override on a persisted, state-derived prerequisite and
record the decision:

- In `tools/registry.ts#withRequiredArgs`/`REQUIRED_TOOL_ARGS`, keep
  `trafficOverride` but add a `varianceId` alternative for each field-work verb
  that admits the override; validate in `tools/registry-work-orders.ts`,
  `tools/registry-work-order-planting.ts` and
  `tools/registry-work-order-harvest.ts` against a new bounded seam (e.g.
  `extendedSystems.managementVariances` holding `{id, fieldId, kind:'wet'|'frozen',
  approvedDay, expiresDay}`), or against an existing certification id.
- Refuse with a registered code `TRAFFIC_VARIANCE_REQUIRED` naming
  `enablingTool: '<the variance tool>'` when absent or expired; echo any
  caller-supplied variance reason/cost label in `ignoredArgs`.
- Persist the accepted variance id on `WorkOrderEffectData` and stamp it into
  the machinery context so `weatherWearMultiplier` still applies the forced
  multiplier only to an approved forced pass.
- Register the new code in `src/farmbench/tools/tool-codes.ts#TOOL_RESULT_CODES`
  and `#DOMAIN_REJECTION_CODES` (status `rejected`, not `HARNESS_ERROR`).

**Positive regression scenario.** With an approved, in-date `wet` variance for
`F-001`, `plant_field trafficOverride:true` on a saturated field succeeds, the
order carries the variance id, and the completion posts the forced 1.5× wear
and +0.10 fuel uplift exactly once.

**Negative regression scenario.** The same call without a variance is refused
with `TRAFFIC_VARIANCE_REQUIRED` and a named enabling tool; an expired variance
or a variance for a different field is refused; replaying the same order id does
not post a second wear/fuel charge.

---

## CT-03 (Resolved since prior audit) — Tile blowout is live and recoverable

**Resolution (source-verified).** `engine/agronomy-field-weather.ts#settleFieldWeatherAndSoil`
L173–248 calls `tile-drainage.ts#applyTileBlowout` (L573), emits one deduped
`NOTICE-TILE-BLOWOUT-<field>-<year>-<day>` with code `TILE_BLOWOUT`, and queues a
`construct`/`repair_tile` work order with an engine-derived `repairCostCents`.
`repairTileBlowout` lives in `tile-drainage.ts#repairTileBlowout` L592 and is
called by `tools/registry/infrastructure.ts#repair_tile` L1044–1130 and
`engine/crop-interventions.ts#applyTileRepairCompletion` L178–214. Condition and
coefficient restoration are persisted; cost posts once. No action required.

---

## CT-04 (Low) — `compactionUplift` "advisory, not read by settlement" comment contradicts live callers

**What is broken (source-verified).** `src/farmbench/engine/soil-grading.ts`
L125–131 says `compactionUplift` "is advisory and not read by settlement", but
the same file's `soilGradingQualityFactor` calls it at L528 for a wet uplift
when `compaction > 0 && waterFilledPoreSpace !== undefined`, and
`engine/crop-operations.ts#compactionAfterPass` L460 calls it to produce the
persisted increment. The doc/handler parity is stale (harvest settlement itself
does not pass WFPS — `crop-completion-harvest.ts` L918–944 — so there is no
double-count defect, only a comment defect).

**Exact fix.** Rewrite the `soil-grading.ts` L125–131 comment to name the live
callers: "`compactionUplift` is a bounded state increment; `compactionAfterPass`
persists it on `field.compaction`, `soilGradingQualityFactor` may add a live wet
uplift for advisory reads, and harvest settlement consumes the persisted value
without re-deriving it." Update `lat.md/enterprise-economics.md` "Varieties and
soil grading" if it repeats the advisory wording.

**Positive regression scenario.** A doc/source parity check that scans
`@lat:` comments naming `compactionUplift` finds the named live call sites and
passes.

**Negative regression scenario.** A comment that still claims "not read by
settlement" while `grep` finds `compactionUplift(` in `soil-grading.ts` or
`crop-operations.ts` fails the check.

---

## CT-05 (Low) — `field.trafficOverride` is read but never written

**What is broken (source-verified).** `engine/state/field-state.ts#FieldState`
declares `trafficOverride?: boolean` (L46) and
`engine/agronomy.ts#createAgronomySystem` reads it at L1471
(`(field as {readonly trafficOverride?: boolean}).trafficOverride === true`).
No tool, scenario or runner writes it: the only `trafficable: true` writes are
the opening (`scenario.ts#buildStartingState` L715) and new lease/auction fields
(`leases.ts`, `land-auctions.ts`). Per-order `trafficOverride` is the only live
override. The field-level branch is unreachable except by hand-edited state.

**Exact fix.** Either (a) delete `field.trafficOverride` from
`state/field-state.ts#FieldState` and remove the L1471 branch, relying solely on
`trafficOverrideFor(order)` (`scheduler/index.ts` L588–592) as CT-02 is fixed;
or (b) expose and persist it through a field tool with the same variance gate as
CT-02. Update `lat.md/crops.md#Soil` / `lat.md/scheduler.md#Work orders` to name
the chosen owner.

**Positive regression scenario.** After (a), no orphan read of
`field.trafficOverride` remains and a forced pass still settles through the
order-level override with its variance id.

**Negative regression scenario.** A forced pass with no order-level override is
refused on untrafficable ground; no code path can revive work by hand-setting a
field flag.
