# Findings and fixes

**Audit header:** seed `1` (designated) · ruleset `realism_v1` · opening `standard` · horizon 365 days / 1,460 ticks · persona: dairy + greenhouse + apiary · source-only, runtime **not re-probed**.

Severity scale: **Critical** core-loop blocker / state corruption / harness crash / money mint;
**High** advertised capability dead, materially misleading, economically exploitable, or major
compliance gap; **Medium** partial mechanic / hidden state / material agent friction; **Low**
localized schema/document/helper drift.

No finding below was observed at runtime. Each is derived from current source and is labelled
accordingly; no fix was applied (the audit must not modify source, tests, catalogs, config or
`lat.md/`). Counts: **0 Critical, 0 High, 2 Medium, 1 Low**.

---

## F105-01 / TESC-01 (Medium) - shared-asset costs have no enterprise allocation

- **Evidence class:** source-verified (finding ID and severity are **historical** from the prompt's implementation notes; reality re-confirmed at current symbols).
- **Location / current symbol owners:**
  - `src/farmbench/engine/ledger.ts#LedgerEntry`:25-29 and `#LedgerPosting`:32-40 (no enterprise field on any entry).
  - `src/farmbench/engine/power-system.ts#advancePowerNight`:361-434 (generator fuel posted at 378-391 as one `utilities`/`cash` pair, memo `'Generator fuel: outage night'`).
  - `src/farmbench/engine/infrastructure-assets.ts#postFlowerCoolerOperatingCost`:683-716 (cooler energy/handling posted once per structure/day).
  - `src/farmbench/engine/diversified-enterprises.ts#DIGESTATE_HANDLING_COST_CENTS_PER_KG`:293, used in `#settleBiogasRevenue`:1282 and posted 1335-1346.
  - `src/farmbench/engine/scheduler/index.ts#postWorkOrderCosts` (fuel/wear from one work order whose `enterpriseId` is never read by the posting).
- **Stage:** 4 (shared asset) / 5 (settlement).

**Mechanism.** Work orders carry `enterpriseId` (`scheduler/work-orders.ts#WorkOrderState`:444,
defaulted to `fieldId` at 623-624) and the scheduler uses it only to round-robin dispatch
(`sortWorkOrders`:1575-1601). Every cost posting funnels through `postLedgerEntry(ledger, clock,
memo, entries, onceKey?)` (`ledger.ts:150-156`) where an entry is
`{ accountId, direction, amountCents }`. There is no `enterpriseId`, `costCentre` or work-order
reference on the entry, so a dairy, greenhouse or apiary use of the generator/cooler produces an
indistinguishable farm-level debit. A codebase grep finds `enterpriseId` only in work orders, id
allocation (`core/ids.ts:149,231`), the `retire_enterprise` tool argument and observation
projections; there is no `sharedCost`/`allocateCost` symbol.

**Nuance (does not refute).** `flower-enterprise.ts#allocateCents`:290-319,
`#flowerActivityWeights`:327-348 and `#flowerCoolerAllocation`:350-368 already split one shared
cooler pool across flower crops in a **read-only projection** consumed by
`flowerEnterpriseBudget`:848. It never re-posts the ledger and is per-crop, not per-enterprise,
so it does not apply to dairy/greenhouse/apiary or to generator fuel/wear.

**Why Medium.** The debit-once and shared-state halves work; the missing allocation is a partial
mechanic / hidden state / material agent friction: an agent cannot tell which enterprise consumed
the shared pool, so it cannot price one enterprise's profitability or choose which to curtail
when the budget binds. No money is minted and no core loop is blocked.

**Fix (exact).**
1. In `src/farmbench/engine/ledger.ts`: add `readonly enterpriseId?: string;` to `LedgerEntry`
   (25-29) and thread it through `postLedgerEntry` (150-156) and
   `postOnceKeyedLedgerEntry` (283-320); leave the field optional so existing callers and golden
   manifests stay schema-valid, and include it in the once-key where relevant.
2. In `src/farmbench/engine/scheduler/index.ts#postWorkOrderCosts`: pass the bound order's
   `enterpriseId ?? fieldId` into the fuel/wear ledger entries.
3. In `src/farmbench/engine/power-system.ts#advancePowerNight`: replace the single
   `'Generator fuel: outage night'` posting with one entry per enterprise that drew power, using
   a deterministic integer split (`allocateCents`-style largest-remainder) whose parts sum
   exactly to `costCents`; keep the farm-level once-key on the night so a replay cannot double-post.
4. In `src/farmbench/engine/infrastructure-assets.ts#postFlowerCoolerOperatingCost`: split the
   cooler energy/handling pool by measured use (cooler-nights or handled units per enterprise)
   with the same integer-conserving allocator, and mirror the split in
   `flower-enterprise.ts#flowerCoolerAllocation` so the read projection and the ledger agree.
5. Expose the per-enterprise split through `src/farmbench/tools/registry/diversification.ts#get_enterprise_status`
   and `get_action_capacity` so the agent can see fuel/wear/power by enterprise.
   *Minimal alternative if the ledger shape must not change*: add a read-only
   `sharedCostAllocationForState` projection (modelled on `flowerCoolerAllocation`) keyed on
   `order.enterpriseId` and published through `get_enterprise_status`; do not re-post the ledger.
6. Keep `LedgerPosting.onceKey` and `total === assets − liabilities` invariants intact; the
   split must not change posted totals. Sync `lat.md/enterprise-economics.md#Ancillary income`
   (out of scope for this audit, to be done by maintainers) with the new field.

**Positive regression.** With three queued orders from `enterpriseId` dairy, greenhouse and apiary
that each consume one measured unit of generator fuel/cooler use, the ledger contains three
entries with the corresponding `enterpriseId` whose `amountCents` sum exactly to the old single
farm-level debit, and `get_enterprise_status` reports the same three numbers.
**Negative regression.** A replayed Night or a retried work-order binding produces no second
entry (once-key holds); zero measured use posts zero and leaves cash unchanged; a caller-supplied
`enterpriseId` on a tool argument is ignored - the id comes only from the persisted order.

---

## TESC-03 (Medium) - "three activated enterprises" is not a first-class modelled partition

- **Evidence class:** source-verified (newly derived in this audit; not carried from a prior report).
- **Location / current symbol owners:**
  - `src/farmbench/engine/active-domains.ts#activeDomains`:11-35 (no `dairy`/`greenhouse`/`flowers` predicate).
  - `src/farmbench/engine/tick.ts#CANONICAL_SYSTEM_ORDER`:26-43 and `#runTick`:83-120; `src/farmbench/engine/systems.ts#standardSystemNames`:131-149 (one global system set, no per-enterprise tick set).
  - `src/farmbench/engine/scoring.ts#NavBreakdown`:63-109 / `#NAV_BUCKET_BASES`:122-155 / `#assembleNav`:949-971 (asset-family buckets only).
  - `src/farmbench/tools/registry.ts#availableToolsForState`:1054-1088 and `LIVESTOCK_ONLY_TOOLS`:1041-1051.
  - `src/farmbench/tools/livestock/apiary.ts#manage_bees`:46 / `src/farmbench/tools/livestock/bees.ts#get_bee_treatment_guard`:23-48 (apiary tools ungated at opening).
- **Stage:** 1 (activation) / 5 (settlement).

**Mechanism.** `activeDomains` can only return `farm, livestock, apiary, bees, machinery, storage,
manure, aquaculture`. Dairy work rides on `livestock`; greenhouse is a field-local seam served by
`manage_greenhouse` in domain `field_work` with no `prerequisite`; flowers are a crop seam. The
engine runs one `CANONICAL_SYSTEM_ORDER` of 16 systems with `assertSameSystemSet`, and
`standardSystemNames` conditions on options (`animals`, `apiary`), not on state domain presence -
there is no tick set per enterprise. NAV buckets are asset families: dairy value is in
`livestock`, flowers in `growingCrops`/`inventory`/`structures`, greenhouse in
`structures`/`growingCrops`, apiary in `apiary`. Conversely, apiary/bees tools carry no
`prerequisite:'apiary'`, so they are advertised at the opening where `state.apiary` is empty and
fail with `UNKNOWN_ID`/`NOT_FOUND` (`get_bee_treatment_guard` does at least name
`manage_bees action:establish` as the enabling tool). The strategy's claim "three activated
enterprises each contribute their own tick set" has no literal source counterpart; what exists is
one global tick loop with per-domain Night passes (`labor-system.ts#runNightDomainPasses`:520-559).

**Why Medium.** The world is playable and the three enterprises can be composed from herd/field/bees
seams, but there is no way for an agent to see or reason about three activated enterprises as
such: no capability row for dairy/greenhouse, no per-enterprise tick or settlement read, and an
apiary tool that advertises before its state exists. That is a partial mechanic plus material
agent friction, not a dead advertised capability.

**Fix (exact).**
1. In `src/farmbench/engine/active-domains.ts#activeDomains`: add a `dairy` predicate (a herd with
   a dairy species plus a delivered parlor/tank) and a `greenhouse` predicate (any field with a
   protected-cover/greenhouse seam), and extend `domainCapabilityMap`/`enterpriseCapabilityReport`
   with matching rows so `get_observation` discloses them. Keep `flowers` as a crop-seam row.
2. In `src/farmbench/tools/registry/greenhouse.ts#greenhouseToolEntries`: declare
   `prerequisite: 'greenhouse'` **only** for climate/beneficial/status actions; leave
   `action:'enable'` ungated with an enabling-tool hint, mirroring the apiary `establish` pattern.
3. In `src/farmbench/tools/livestock/apiary.ts`/`bees.ts`: add a domain-aware availability
   predicate to post-establishment actions (harvest, contracts, treatments) while leaving
   `manage_bees action:establish` callable so colonies can be created; dispatcher will then name
   the enabling tool instead of returning `UNKNOWN_ID`.
4. In `src/farmbench/engine/scoring.ts`: add `dairyNavCents`, `greenhouseNavCents` and
   `flowersNavCents` as **memo buckets** in `NavBreakdown`/`NAV_BUCKET_BASES`, computed from the
   underlying herd/structure/crop seams but **excluded from `total` and
   `navAssetTotalCents`** exactly as `landEnterpriseReceivable` is (947, 1004-1007), so no value
   is double counted. Publish them through `get_nav_breakdown` and `get_enterprise_status`.
5. If per-enterprise tick observability is required, add an enterprise dimension to
   `runNightDomainPasses` notices rather than new `CANONICAL_SYSTEM_ORDER` slots; do not split the
   canonical system set (that would break `assertSameSystemSet`).
6. Sync `lat.md/state-model.md#Active domains` and `lat.md/scoring.md` after the code change
   (documentation edit by maintainers; not performed in this audit).

**Positive regression.** After establishing one dairy herd, enabling one greenhouse field and
establishing one colony, `get_observation` reports all three capability rows `active:true`, and
`get_nav_breakdown` reports three non-zero memo buckets that still reconcile
`total === assets − liabilities` with no double count.
**Negative regression.** On the untouched opening (layer herd, no colonies, no greenhouse seam),
apiary harvest/contract tools are hidden with `TOOL_NOT_AVAILABLE` + `manage_bees action:establish`,
greenhouse climate/read tools are hidden with `manage_greenhouse action:enable`, and all three
memo NAV buckets are zero; replaying a Night does not advance a non-existent enterprise.

---

## TESC-02 (Low) - `DEFAULT_CAPACITY_RESOURCES.crew` never becomes effective crew

- **Evidence class:** source-verified (ID and severity are **historical** from the prompt's implementation notes; re-confirmed at the current symbol).
- **Location:** `src/farmbench/engine/scheduler/capacity.ts#DEFAULT_CAPACITY_RESOURCES`:81-85 (`crew: 2`) and `#capacityResourcesForState`:343-408 (crew derivation at 389).
- **Stage:** 2 (shared capacity).

**Mechanism.** `capacityResourcesForState(state, base = DEFAULT_CAPACITY_RESOURCES, catalog?)`
returns `crew: 1 + employed` (389), where `employed` counts `state.labour?.workers` with
`employed === true` (348-351). Every live caller passes a real `FarmState` (dispatch,
Night, `get_action_capacity`, work-order creation/activation helpers), so the constant's `crew:2`
is never the effective crew: an unstaffed farm gets crew 1, not 2. `base.machines` is used only
when the fleet is empty (392-394); `base.trucks` is never read (398). Meanwhile
`lat.md/scheduler.md:49,174` describes `crew: 2` as a floor/fallback, so source and docs disagree
about the constant's meaning. The derived crew itself is live and consumed by `phaseCapacity`
(497-500), `availableSlotsFor` (652-662), squad claims (696-744) and dispatch (index.ts:709-716),
so this is localized drift, not a broken pool.

**Why Low.** A single constant value is dead and a doc line is stale; no advertised capability is
dead, no state is corrupted, and no economics change.

**Fix (exact).** In `src/farmbench/engine/scheduler/capacity.ts#DEFAULT_CAPACITY_RESOURCES`: set
`crew: 1` (the actual `1 + 0 employed` unstaffed baseline) and rename the field's role in its
comment from "floor" to "unstaffed-farm fallback"; alternatively delete `crew` from the constant
and introduce an explicit `UNSTAFFED_CREW = 1` used when `state.labour` is absent. In
`lat.md/scheduler.md:49,174` (maintainer doc edit, out of scope here) change "crew 2" to "crew 1
unstaffed baseline" so the doc matches the derivation. Do **not** change `crew: 1 + employed` at
389 - raising the constant to a 2-hand floor would create the phantom slot the docs forbid.

**Positive regression.** With no employed hands, `get_action_capacity` reports `crew:1` and
`schedulableCrew` derived from a one-hand farm; hiring one hand raises reported crew to 2 and the
scheduler's `phaseCapacity` by the same amount.
**Negative regression.** A stateless caller that omits `FarmState` receives crew 1 (never 2), and
no work order binds a second operator to a one-hand farm.

---

## Resolved since prior audit (not open - listed for completeness)

The prompt's implementation notes mark these as resolved; each was re-checked against current
source and is **not** re-reported above:

1. **Scheduler arbitration / pause / resume wired** - `work-orders.ts#compareWorkOrderUrgency`:1541-1557, `#sortWorkOrders`:1559-1603, `#queueWorkOrder`:786-804, `#selectNextQueuedOrder`:1731-1753, `#resumeWorkOrder`:837-862, `carry-over.ts#autoResumeDecision`, `scheduler/index.ts#createSchedulerSystem` Night block 2341-2523 and `#applyResumeDecisionPlan`:2212-2269; all have live callers.
2. **Capacity derivation is state-derived** - `capacity.ts#capacityResourcesForState`:343-408 consumed by dispatch (index.ts:676,2292), public tools (scheduler.ts:201) and dispatcher context (dispatcher.ts:1539).
3. **Shared ancillary caps live** - `ancillary-income.ts#phaseAncillaryCapCents`:41-47, `#cappedAncillaryIncomeCents`:67-75, `#seasonAncillaryRemainingCents`:32-37, `#ancillaryDominanceGuard`:183-193.
4. **Land-enterprise NAV double count removed** - `scoring.ts#assembleNav`:947-971 computes but excludes `landEnterpriseReceivable`/`leaseRentLiability` from totals; `navAssetTotalCents`:1379-1402 and the comment at 1004-1007 confirm.
