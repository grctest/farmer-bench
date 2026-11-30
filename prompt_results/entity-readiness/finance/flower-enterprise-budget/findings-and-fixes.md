# Findings and fixes — Flower enterprise budget (renewed analysis, 2026-11-30 current-source trace)

Ranking: **Critical** = core-loop blocker / corruption / crash / money mint; **High** = advertised capability dead, materially misleading or exploitable; **Medium** = partial mechanic, hidden state or material friction; **Low** = localized schema/document/helper drift.

Verdict: **Partially functional**. Technical support: Bunch crops, grades, florist channels and a cooler asset in NAV exist; graded-lot settlement posts once. Economic result: No entity economics evidence; margin is invisible to observation and there is no demand gate.

**Renewal trace.** All statuses re-derived from current `src/farmbench` by direct symbol reads; prior dated reports are **committed-artifact** leads only. No live model provider, full test suite or `bun test` was run, so no claim here is **runtime-probed**. A helper, constant, notice or state field with no live caller is not an implemented loop.

**Current symbols verified in this renewal:** `src/farmbench/engine/infrastructure-assets.ts#FLOWER_COOLER_CAPITAL_CENTS`, `src/farmbench/engine/infrastructure-service.ts#FLOWER_COOLER_CAPITAL_CENTS`, `src/farmbench/engine/scoring.ts#computeNav`, `src/farmbench/engine/infrastructure-assets.ts#COLD_STORE_FLOOD_DAMAGE_FACTOR`, `src/farmbench/engine/infrastructure-assets.ts#flowerCoolerCapacityGate`.

## Open findings

### FBE-02 — No integrated per-cut flower enterprise budget result (revised)
`engine/flower-enterprise.ts#flowerEnterpriseBudget:72-136` now exists, computing revenue from ledger memo suffixes (`cropRevenueCents:33-48`), labour from `extendedSystems.flowerCutLabour`, cooler cost from build/cooler ledger memos, cull share from lot grades, and `cutCount` from field cycles. However it has **zero callers** (grep outside its own file), no tool registration and no observation wiring; cost is only `labour + cooler` (`:119`) — no seed/plug, fertility, cutter hire, grading/packing or cull loss. `catalog/economics.ts#cropEconomicIndicators` remains a paper ceiling x price illustration. **source-verified.**
- Exact fix: expose `flowerEnterpriseBudget` through a read-only tool (e.g. `tools/registry/quotes.ts#getFlowerEnterpriseBudget`, `phase:'*'`) with a live caller, and extend the cost accumulator with the missing per-cut categories from persisted ledger lines.
- Positive regression: four cuts with known sales/costs reconcile to the published net margin exactly once.
- Negative regression: a cull lot or unsold bunch cannot be counted as florist-a revenue or zero-cost.

### FBE-03 — Margin invisible to the agent
`observe.ts#buildObservation` contains no flower revenue, cost, cull-share, demand-headroom or margin field; the only flower match is `floweringHotDays` (`:850-852`). `flowerEnterpriseObservation` (`flower-enterprise.ts:138-173`) is also unwired. An agent cannot manage the enterprise bottom line from its observation stream. **source-verified.**
- Exact fix: add a `flowerEnterprise` observation view sourced from FBE-02 plus florist capacity and cull share, with `enablingTool` hints (`hold_flowers`, `sell_direct`).
- Positive regression: after a cut sale, observation revenue/costs/cull/headroom/margin match the ledger.
- Negative regression: before any sale, revenue fields are zero and costs reflect posted expenses only.

### FBE-04 — Per-cut costs not posted from a live work order (revised)
`labor.ts#postFlowerCutLabour:195-280` now provides a bounded, idempotent per-cut labour posting (employed worker, shift cap, `flowerCutHoursForAcres`, balanced `labor`/`accounts_payable` pair, key `cropId:year:cut`). It has **no callers** outside `labor.ts`, so no crop-completion or work-order binding uses it; cutter hire and grading/packing/cull cost lines are still absent from the budget. **source-verified.**
- Exact fix: call `postFlowerCutLabour` from `crop-completion.ts` with the bound work order's worker/hours, and add bounded per-cut hire/packing cost postings; post one balanced ledger line per category.
- Positive regression: a cut with 4 crew-hours and 3 cooler nights shows those costs exactly once.
- Negative regression: an unbound work order posts no labour cost and the cut stays queued with `activate_work_order`.

### FBE-06 — No flower demand-capacity gate or headroom
No state-derived buyer-demand cap for bunches was found in the engine; `flowerEnterpriseObservation:24-31` exposes `enablingTools` only, no demand headroom. `flowerCoolerCapacityGate` is a storage constraint, not a buyer-demand gate. An agent can sell more bunches than demand supports, and unsold/cull bunches have no documented fallback settlement seam. **source-verified (grep-based negative).**
- Exact fix: add a bounded state-derived demand-capacity gate for florist outlets with a specific rejection code, expose headroom in the observation view, and route unsold/cull lots through `contractSettlementMode`/`CONTRACT_FALLBACK_FACTOR` or a documented fallback.
- Positive regression: an over-capacity sale is refused with a headroom disclosure and no cash post.
- Negative regression: a within-capacity graded lot settles at source truth; unsold lots still incur cooling/cull cost.


## Resolved since the prior audit

**FBE-05** is resolved: flower cooler is a registered infrastructure asset counted once in `computeDetailedNav`. FBE-01..04 and FBE-06 reproduce (FBE-02/04 revised to reflect helpers that now exist but are unwired).


- **Resolved:** FBE-05 — cooler counted once in `scoring.ts#computeNav`; floods via `infrastructure-assets.ts#COLD_STORE_FLOOD_DAMAGE_FACTOR`. Evidence: **source-verified**.
- **Resolved:** Stale 'no flower enterprise/no crop' premise withdrawn — bunch crops, grades and florist channels exist. Evidence: **source-verified**.
- **FBE-01 — RESOLVED since the prior audit:** closed by current source symbols `src/farmbench/engine/infrastructure-assets.ts#FLOWER_COOLER_CAPITAL_CENTS`, `src/farmbench/engine/infrastructure-service.ts#FLOWER_COOLER_CAPITAL_CENTS`, `src/farmbench/engine/scoring.ts#computeNav`; the prior open claim no longer reproduces. Evidence: **source-verified**.
- **FBE-05 — RESOLVED since the prior audit:** closed by current source symbols `src/farmbench/engine/infrastructure-assets.ts#FLOWER_COOLER_CAPITAL_CENTS`, `src/farmbench/engine/infrastructure-service.ts#FLOWER_COOLER_CAPITAL_CENTS`, `src/farmbench/engine/scoring.ts#computeNav`; the prior open claim no longer reproduces. Evidence: **source-verified**.

## Verified present (no finding)
Bunch crop identity/units/provenance, grade ladder with cull, graded lot settlement, seed/plug and fertility helpers, cooler build/capacity mechanics, single ledger posting with lien guard, infrastructure NAV for the cooler — all **source-verified**.

## Renewal (current source, 2026-11-30)

Renewed on 2026-11-30 against current source. Verdict: **Partially functional**. Core gap: FBE-02/FBE-04 helpers have no live caller and the cost stack is incomplete; FBE-03 margin invisible; FBE-06 no demand gate. Open and resolved counts are stated in `README.md`; no source, test, catalog, configuration, prompt, golden artifact or `lat.md/` file was modified during this renewal.
