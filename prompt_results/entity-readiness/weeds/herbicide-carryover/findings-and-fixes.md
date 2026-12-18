# Findings and fixes — herbicide carryover

Severity ranking: **Critical** (core-loop blocker, state corruption, harness
crash or money mint), **High** (advertised capability dead, materially
misleading, economically exploitable or major compliance gap), **Medium**
(partial mechanic, hidden state or material agent friction), **Low** (localized
schema/document/helper drift).

Counts: **0 Critical, 0 High, 3 Medium, 3 Low**. Every finding is
`source-verified` from the current working tree; none was runtime-probed.

---

## HC-01 — Carryover decision threshold and recovery hint are undisclosed; alerts fire below the real gate

**Severity: Medium** (hidden state and material agent friction: a residue that
gates planting can be invisible, and the published alert points at a tool that
does not disclose it).

**Evidence class:** source-verified.

**Current source:**
- The planting gate fires whenever `carryoverPlantBackDays(carryover) > 0`, i.e.
  `round(carryover × 30) ≥ 1` ⇒ carryover **≥ ~0.017**
  (`src/farmbench/engine/application-constraints.ts#carryoverPlantBackDays` line
  427, `#CARRYOVER_PLANT_BACK_DAYS_PER_UNIT = 30` line 425; gate at
  `src/farmbench/tools/registry/field-work.ts` lines 320–360, returning
  `PRECONDITION_FAILED` / `PLANT_BACK_RESIDUE` with `requiredDays`,
  `elapsedDays`, `carryover` and `enablingTool: 'advance_one_day'`).
- Both carryover alerts fire only at **carryover ≥ 0.4**:
  `src/farmbench/engine/observe-alerts.ts#weedManagementAlerts` lines
  2571–2585, and `src/farmbench/tools/registry/observability.ts#weedRiskView`
  lines 472–478 (`HERBICIDE_CARRYOVER_HIGH`). A residue of 0.02–0.39 therefore
  blocks `plant_field` with no prior alert.
- Both alerts name `enablingTool: 'get_crop_guide'`, but that tool's own
  description is "Mechanics only, no agronomic judgment" and it publishes
  stages, GDD targets, planting windows, intercrop strips and zone harvest
  thresholds — **no carryover, no plant-back wait**
  (`src/farmbench/tools/registry/observability.ts#getCropGuide` order 7.5,
  lines 1671–1682). The planting gate's actual recovery is `advance_one_day`.
- `scout_field` publishes the cost-ordered weed ladder and resistance but no
  carryover state or threshold (`src/farmbench/tools/registry/field-work.ts`
  lines 985–1019); `buildObservation` publishes carryover only through the
  ≥0.4 alert (`src/farmbench/engine/observe-views.ts` line 5076). The
  `fieldDecisionProjection` read has no carryover field
  (`src/farmbench/engine/observe-alerts.ts#fieldDecisionProjection` line 3427).
- No re-entry or rotation advisory prices the residue: `REI` disclosure
  (`observability.ts` line 975) carries only `rei`; `rotationDiversityAdvisory`
  has no carryover input. This is the prompt's expected advisory boundary, but
  it leaves the plant-now-versus-wait tradeoff unpriced for the agent.

**Why it matters:** the agent is told "check the following crop with
get_crop_guide", reads a bulletin with no residue information, plants, and is
refused `PLANT_BACK_RESIDUE` with no earlier warning. The two settlement
consequences (`crop-completion.ts` line 856 up to −15% planting fitness;
`yield.ts#soilMemoryYieldFactor` line 381 up to −10% yield) are also not
disclosed as a decision input.

**Exact fix:**
1. `src/farmbench/engine/observe-alerts.ts#weedManagementAlerts` and
   `src/farmbench/tools/registry/observability.ts#weedRiskView` — replace the
   hard-coded `carryover >= 0.4` predicate with
   `carryoverPlantBackDays(carryover) > 0`; add `requiredDays`, the current
   elapsed days and the two bounded yield penalties (0.15 and 0.10 × carryover)
   to `data`; set `enablingTool: 'advance_one_day'` (or publish both
   `get_field_status` and `advance_one_day`).
2. `src/farmbench/tools/registry/field-work.ts#scout_field` — add a bounded
   `carryover` advisory row with the same computed `requiredDays` and enable
   `advance_one_day`, so the free read the agent is told to use can actually
   price the decision.
3. Either add a carryover/plant-back block to
   `src/farmbench/tools/registry/observability.ts#getCropGuide`, or change the
   alert/enabling-tool strings to `get_field_status`; do not leave an alert
   pointing at a tool that omits the state.

**Positive regression scenario:** seed 1, standard realism opening, completed
herbicide spray at day 300 stamping carryover ≈0.25 (8-day wait) on a 40-acre
field; `get_observation` and `get_field_status` both disclose `carryover`,
`requiredDays = 8`, the two yield penalties and `advance_one_day` **before** day
308; `plant_field` at day 307 returns `PLANT_BACK_RESIDUE`, at day 308 it is
admitted.

**Negative regression scenario:** an unsprayed field (`carryover = 0`) produces
no carryover alert and `requiredDays = 0`; a stale or caller-supplied carryover
key in tool args is ignored/echoed and never lowers or raises the disclosed
threshold; the advisory reads leave `field.herbicideCarryover`, cash and the
ledger byte-identical.

---

## HC-02 — Advertised herbicide ladder price and labour hours are not the settled basis of a chemical weed pass

**Severity: Medium** (materially misleading economics: the agent compares
controls with a number the ledger never posts).

**Evidence class:** source-verified.

**Current source:**
- `src/farmbench/engine/application-constraints.ts#WEED_TOOL_ECONOMICS`
  (lines 1600–1610) publishes weeder 800¢/ac (0.4 h), hoe 1,400¢/ac (0.6 h),
  herbicide **2,800¢/ac (0.1 h)**; `src/farmbench/tools/registry/field-work.ts`
  lines 996–1009 publishes all three with `weedLadderNote` "Cost-ordered
  advisory ladder; scouting itself charges no weed tool cost and books no work".
- `weedPassChargeCents` (line 1696) is live at
  `src/farmbench/engine/agronomy.ts#weedCompletionCharges` line 825, but only for
  an `operation:'weed'` order. A normal public `spray_field` creates an
  `operation:'spray'` order, charged by `pestTreatmentChargeCents(profile,
  acres)` at agronomy.ts line 835 — e.g. the waterhemp profile price, not 2,800¢
  (`src/farmbench/engine/pests.ts#pestTreatmentChargeCents` line 295). The
  chemical inventory value is debited separately at completion
  (`src/farmbench/engine/crop-operations.ts` around lines 943–969).
- `labourHoursPerAcre` appears only in the constant, the catalog-row builder and
  the scouting readout; no settlement consumer reads it. Actual crew hours come
  from scheduler capacity (see historical lead HC-H2 below).

**Why it matters:** the carryover/plant-back decision competes with chemical
control cost. A season plan priced at the advertised 2,800¢/ac is miscalibrated
against the posted profile-plus-litres charge.

**Exact fix:**
1. `src/farmbench/engine/agronomy.ts#weedCompletionCharges` — for a completed
   `spray_field` whose resolved guild is weed, charge through
   `weedPassChargeCents('herbicide', order.acres)` as the single authority and
   keep `pestTreatmentChargeCents` as an advisory explanation; OR
2. if profile pricing is intended, `src/farmbench/tools/registry/field-work.ts#scout_field`
   must publish the settled basis (`treatmentCostCentsPerAcre` + catalog product
   price) and mark `labourHoursPerAcre` `advisoryOnly: true`.
3. `src/farmbench/engine/application-constraints.ts#WEED_TOOL_ECONOMICS` —
   either remove the unreachable `herbicide` charge row or align its number with
   the settled charge; route published labour hours to a settlement consumer or
   label them advisory at the read site.

**Positive regression scenario:** seed 1, a 10-acre `spray_field` with a weed
profile posts a `crop_protection` debit equal to the published ladder figure ×
acres (or the scouting readout reports the true profile + product-litre basis
and flags labour advisory); a 10-acre weeder pass posts 800¢/ac through
`weedPassChargeCents`.

**Negative regression scenario:** caller-supplied `costCentsPerAcre`,
`labourHoursPerAcre` or `price` keys cannot change either posting; replaying the
same completed order id posts no second weed charge (dedupe via
`src/farmbench/engine/agronomy.ts#withWeedOrderTags`).

---

## HC-03 — Mechanical weed legality is enforced destructively at settlement, not as a non-destructive tool-boundary rejection

**Severity: Medium** (the prompt requires each rejection to be specific,
non-destructive and recoverable; this one is specific and recoverable but books
seed spread and stand damage).

**Evidence class:** source-verified.

**Current source:**
- `src/farmbench/engine/application-constraints.ts#weedToolDecision` (line 912)
  returns `HOE_NON_ROW_CROP` and `WEED_TOO_LARGE_FOR_MECHANICAL` with
  `allowed: false`, `efficacy: 0`.
- Its only production caller is
  `src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion`
  line 1679. When `!decision.allowed`, the pass still completes: lines
  1751–1762 emit a notice with the specific code and
  `enablingTool: 'spray_field'`, and lines 1795–1803 book an increased seedbank
  plus stand damage. There is no tool-boundary call:
  `src/farmbench/tools/registry-work-orders.ts#createOperationWorkOrder` and
  `#resolveOperationSeams` (lines 726–818) resolve implement geometry only;
  `src/farmbench/tools/registry-work-order-activation.ts#activateOperationWorkOrder`
  (line 832) likewise checks capability but not stage/geometry legality.

**Why it matters:** an agent that follows the advertised ladder (hoe for medium
weeds) on a broadcast crop, or uses steel on large weeds, cannot be stopped
before the work order is bound and completed; the "rejection" is a priced
damage event. It is specific and recoverable (`spray_field`), but not
non-destructive.

**Exact fix:**
1. `src/farmbench/tools/registry-work-orders.ts#createOperationWorkOrder` — for
   `operation === 'weed'`, resolve the bound implement to a `WeedTool`, read
   `weedStageFromSeedbank(field.weedSeedbank)` and call `weedToolDecision`; on
   `allowed: false` return `PRECONDITION_FAILED` (no state change) with
   `code: decision.code`, `detail` and `enablingTool: 'spray_field'`.
2. Mirror the check in
   `src/farmbench/tools/registry-work-order-activation.ts#activateOperationWorkOrder`
   (near line 832) so a queued order cannot activate after the seedbank grows
   into the large stage.
3. Keep the settlement-time notice/damage only for an explicit forced override
   (e.g. `forceWeedPass: true`) so free-will damage remains priced.

**Positive regression scenario:** seed 1, corn field with `weedSeedbank = 0.8`
(large stage); `start_work_order operation=weed tool=weeder` returns
`PRECONDITION_FAILED` + `WEED_TOO_LARGE_FOR_MECHANICAL` with work orders, cash,
inventory and ledger unchanged; `spray_field` is then admitted after a fresh
weed scouting read.

**Negative regression scenario:** small-stage weeder and medium-stage row-crop
hoe pass the new preflight and settle with the published weeder/hoe charge;
`HOE_NON_ROW_CROP` on a broadcast crop (e.g. wheat) is refused before any
resource binding.

---

## HC-04 — Carryover decay and spray stamp are product-agnostic

**Severity: Low** (localized model simplification; a documented single
authority, not a dead path).

**Evidence class:** source-verified.

**Current source:**
- `src/farmbench/engine/soil.ts#decayHerbicideCarryover` line 1352 uses one
  organic-matter-only daily rate for every product; there is no
  product-half-life table.
- `src/farmbench/engine/crop-operations.ts` lines 1167–1172 stamp carryover as
  `min(1, (appliedRate / label.maxRate) × 0.25 + (underDosed ? 0.1 : 0))` — the
  same 0.25 ceiling for every labelled product.
- Consequence: a labelled persistent product and a short-residual product have
  identical 0.25 residue and identical ~8-day wait from the same full rate.

**Why it matters:** product-specific carryover risk is a standard agronomic
decision input; the published label table has no field to express it, so the
agent cannot differentiate products for rotational risk.

**Exact fix:** add an optional `carryoverHalfLifeDays` (or `carryoverPerUnit`)
field to `CROP_PROTECTION_LABELS` in
`src/farmbench/engine/application-constraints.ts`, derive the daily rate and
stamp magnitude from it inside `src/farmbench/engine/soil.ts#decayHerbicideCarryover`
and `src/farmbench/engine/crop-operations.ts#applySprayWorkOrderCore`, and keep
the current formula as the documented fallback for labels without the field.

**Positive regression scenario:** a long-residual labelled product keeps
carryover above 0.2 for 30 days after a full-rate pass while a short-residual
product falls below 0.05 in the same window; both still gate planting through
`carryoverPlantBackMet` with state-derived `requiredDays`.

**Negative regression scenario:** a label without the new field produces the
current 0.038/day rate at OM 3% and 0.25 stamp; a non-finite or negative
half-life is rejected with `RangeError` before any state mutation.

---

## HC-05 — No committed carryover economics artifact; the declared lens sits outside the published counterfactual registry

**Severity: Low** (evidence gap rather than a runtime defect).

**Evidence class:** source-verified + committed-artifact / historical.

**Current source:**
- `src/farmbench/runner/lifecycle-drivers-environmental.ts` lines 1804–1813
  declares `v6-herbicide-carryover-care-farmer` with a `{ herbicideCarryover: 0.05 }`
  care arm, `{ herbicideCarryover: 0.8 }` control arm and 150,000 / 70,000 cents
  expected bounds, wrapped in `proxyLens`.
- `lat.md/scoring.md` lines 95 and 101 (`committed-artifact`) state the v6
  specs are a separate registry and the committed `docs/reference/scripted-year-baseline.json`
  holds 120 published entries with **no `v6-` ids**; `COUNTERFACTUAL_LENS_IDS`
  maps only the published lenses.
- The operator forbade a fixed-seed dispatcher probe, so no fresh carryover
  economy number was produced in this audit.

**Why it matters:** the static claim "carryover changes graded yield" is
verified, but there is no committed, replayable careful-versus-control evidence
that an agent can profit from managing it within a 365-day horizon.

**Exact fix:** either publish the carryover lens into `COUNTERFACTUAL_LENS_IDS`
and regenerate `docs/reference/scripted-year-baseline.json` with its paired
NAV/cash deltas, or label the lens `provisional`/`advisoryOnly` in the registry
and document that carryover economics are modeled but not evidenced.

**Positive regression scenario:** a committed artifact carries a
`v6-herbicide-carryover-care-farmer` row whose careful-minus-control NAV or cash
delta is strictly positive on the fallback seed, with both terminal hashes
recorded.

**Negative regression scenario:** an unsprayed field with zero carryover shows
identical NAV/cash in both arms; the lens never posts a second settlement
multiplier or ledger entry (it remains an opening-state transform).

---

## HC-06 — Missing-implement weed order names a read tool as the enabling path

**Severity: Low** (localized enabling-tool drift; historical lead re-derived
from current source).

**Evidence class:** source-verified; historical ID `L-41-5` preserved.

**Current source:**
- `src/farmbench/tools/registry-work-orders.ts#resolveOperationSeams` lines
  760–778 refuses `tool=weeder|hoe` when no owned implement matches and returns
  `VALIDATION_ERROR` with `ownedImplements` and
  `enablingTool: 'get_machinery_status'`.
- The real enabling path is `buy_machine` then `configure_machine`
  (`src/farmbench/tools/registry/machinery-configure.ts`); the starting fleet
  has no weed-capable implement and `machineCapabilityVerdict` requires one at
  activation.

**Why it matters:** the agent is told to read status when it must purchase and
attach an implement, costing extra rounds on the opening farm.

**Exact fix:** in `#resolveOperationSeams`, return `enablingTool: 'buy_machine'`
when no owned implement matches; return `configure_machine` when an owned
implement exists but is unattached; keep `ownedImplements` as diagnostic data.

**Positive regression scenario:** fresh seed 1, `start_work_order
operation=weed tool=weeder fieldId=F-001` returns `VALIDATION_ERROR` with
`buy_machine`; after `buy_machine` + `configure_machine` the same call returns
`OK`/`QUEUED` and `activate_work_order` binds the implement.

**Negative regression scenario:** `tool=hoe` with no owned row hoe is still
refused; a caller-supplied unowned implement id is refused; the refusal leaves
`workOrders`, cash, inventory and ledger unchanged.

---

## Resolved since prior audit

The following were listed as resolved in the prompt's "Current implementation
notes (post-remediation)" and were **re-derived from current source**, not taken
on trust. None is re-reported as open.

| Id | Prior claim | Current-source verdict |
|---|---|---|
| **WD-01** | `carryoverPlantBackMet` had no live caller; carryover never gated planting. | **Resolved (source-verified).** `src/farmbench/tools/registry/field-work.ts` lines 320–360 calls `carryoverPlantBackMet(field.herbicideCarryover ?? 0, elapsed)` and returns `PLANT_BACK_RESIDUE` with state-derived `requiredDays` from `carryoverPlantBackDays` and `CARRYOVER_PLANT_BACK_DAYS_PER_UNIT = 30`. Mechanical weeding does not restart the interval (it is computed from completed `spray` orders only). |
| **Audit now-fixed A** | `decayHerbicideCarryover` had no live writer. | **Resolved (source-verified).** `src/farmbench/engine/agronomy.ts` lines 1493–1497 calls it on every field tick (`days = 1/AGRONOMY_TICKS_PER_DAY = 1/4`, four ticks/day, so one full daily factor) and writes `herbicideCarryover` into the replacement field at line 1572. The JSDoc still says "Nightly" (see HC-04-adjacent note in stage 2). |
| **Audit now-fixed B** | Carryover never reached graded settlement. | **Resolved (source-verified).** `src/farmbench/engine/crop-completion.ts` line 856 applies `1 − 0.15 × carryover` to planting fitness, and `src/farmbench/engine/agronomy.ts#soilMemoryYieldFactor` call at lines 1834–1843 applies `1 − 0.10 × carryover` to the daily quality product. Both feed graded lots/cash/NAV. |
| **Audit now-fixed C** | Weed-pass charges were not traceable/dedupable. | **Resolved (source-verified).** `src/farmbench/engine/application-constraints.ts#weedPassChargeCents` (line 1696) is live at `agronomy.ts#weedCompletionCharges` line 825; `agronomy.ts#weedChargeOrderTag`/`#ledgerRecordsWeedOrder`/`#withWeedOrderTags` stamp `weed-pass-order:<orderId>` tags on the single balanced `crop_protection`/`cash` posting built by `src/farmbench/engine/agronomy-charges.ts#settleAgronomyCharges`. |
| **Prior target-folder HC-01** | "Only the planting gate consumes carryover; no re-entry or rotation advisory prices it." | **Partly superseded.** The planting gate is now live and two additional *settlement* consumers exist (planting fitness, soil-memory yield). The *advisory* half is still open and is re-scoped as HC-01 above (threshold/recovery disclosure, scouting silence). |
| **Prior target-folder HC-02 / HC-03** | No fixed-seed carryover economics lane; generic organic-matter formula. | **Retained, refined.** Re-reported as HC-05 (no committed economics artifact) and HC-04 (product-agnostic decay/stamp). |

Historical IDs from other audits preserved where they map onto current-source
findings: `L-41-5` → HC-06; `M-41-3` → HC-02. `F41-03` (resistance gate at
booking but not activation) and `L-41-4` (contradictory seedbank projections)
were read as historical leads but are **outside this entity's scope** (they do
not consume `field.herbicideCarryover`), so they are not reported as open
findings here.
