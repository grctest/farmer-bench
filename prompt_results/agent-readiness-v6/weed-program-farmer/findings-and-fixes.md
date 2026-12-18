# Findings and fixes — weed-program farmer

Severity ranking: **Critical** (core-loop blocker, state corruption, harness
crash, money mint), **High** (advertised capability dead, materially misleading,
economically exploitable, major compliance gap), **Medium** (partial mechanic,
hidden state, material agent friction), **Low** (localized schema/document/helper
drift). Counts: 0 Critical, 0 High, **3 Medium**, **3 Low**. All findings are
`source-verified`; none was runtime-probed.

ID reconciliation: a prior tracked report (present in git HEAD but absent from
the working tree at the start of this run) used `F41-*` IDs. `F41-02` is the same
defect as `L-41-4` below; `F41-03` and `F41-04` remain open and are recorded
under their prior IDs. The prompt's `L-41-3` and `M-41-1` are the resolved leads
from an earlier revision.

---

## M-41-2 — Free scouting can leave no weed-guild record, blocking a herbicide booking

**Severity: Medium** (material agent friction; recovery exists via a paid tool)

**Evidence class:** source-verified.

**Current source:**
- `src/farmbench/tools/registry/field-work.ts#scout_field` lines 763 and
  916–941 selects `profile = pestProfileForCrop(stand.cropId, scopedComponents)`
  and stamps `scoutingEntry.focus = profile?.kind === 'weed' ? 'weed' : 'pest'`.
  `profileForCropState` (`src/farmbench/engine/pests.ts#profileForCropState`,
  lines 517–564) picks the profile with the **highest pressure** among weed,
  insect and disease for the crop/stage.
- `src/farmbench/tools/registry/field-work-resistance.ts#sprayThresholdBlock`
  lines 125–177: for a herbicide (`guild === 'weed'`), `matchingScout` requires
  `focus === 'weed'`; otherwise it returns `ENABLING_TOOL_REQUIRED` with
  `code: SCOUT_REQUIRED` and `enablingTool: 'scout_field'`. It also rejects when
  `treatment.profileId` resolves to another guild.
- On corn/soybean (which publish weed, insect and disease profiles), a free walk
  taken when insect or disease pressure exceeds weed pressure therefore produces
  a `focus:'pest'` record that cannot open a herbicide booking, even though the
  tool the agent was told to call ("re-scout with scout_field") was called.
- Recovery is available: `src/farmbench/tools/registry/info-economy.ts#scout_field_visit`
  accepts `focus=weed` and writes `focus:'weed'` with weed-only pressure through
  `src/farmbench/tools/registry/info-records.ts#toScoutingObservationState`.

**Why it matters:** the advertised enabling tool for the core weed loop is
non-sufficient on multi-pest crops; a correct agent burns rounds and cash before
discovering the paid variant. It is materially misleading, not a blocker.

**Exact fix:**
1. `src/farmbench/tools/registry/field-work.ts#scout_field` — accept an optional
   `focus` argument (`'weed' | 'pest' | 'nutrient' | 'moisture' | 'stand'`) and
   stamp `scoutingEntry.focus` from it when provided; when no focus is given,
   emit one bounded row per observed guild above its action threshold rather
   than collapsing to the single highest-pressure profile. Keep the 12-row cap.
2. `src/farmbench/tools/registry/field-work-resistance.ts#sprayThresholdBlock` —
   when `guild === 'weed'`, accept a fresh `focus:'weed'` entry even if
   `treatment?.profileId` resolves to a different guild, while still applying
   `scoutingPressureBlock` from the weed pressure; keep `RESISTANCE_LIMIT` and
   consultation holds intact.

**Positive regression scenario:** seed 1, standard realism opening, corn field
with insect pressure > weed pressure; call `scout_field focus=weed` then
`spray_field product_id=herbicide-broadleaf rate_l_ac ≤ label max`; expect
`OK`/`QUEUED` (not `SCOUT_REQUIRED`) and a persisted weed-focused scouting row.
Also verify paid `scout_field_visit focus=weed` still satisfies the gate.

**Negative regression scenario:** only a `scout_field_visit focus=pest` (or a
weed read older than `SPRAY_SCOUT_FRESHNESS_DAYS` = 45) is present; expect
`ENABLING_TOOL_REQUIRED` + `SCOUT_REQUIRED` with no inventory, cash or ledger
change. A fresh but below-threshold weed read must still return
`BELOW_ACTION_THRESHOLD`.

---

## M-41-3 — Advertised weed-ladder economics are advisory, not the settlement authority

**Severity: Medium** (materially misleading economics; persona compares controls
with these numbers)

**Evidence class:** source-verified.

**Current source:**
- `src/farmbench/engine/application-constraints.ts#WEED_TOOL_ECONOMICS` publishes
  weeder 800¢/ac (0.4 h/ac), hoe 1,400¢/ac (0.6 h/ac), herbicide 2,800¢/ac
  (0.1 h/ac); `src/farmbench/tools/registry/field-work.ts#scout_field` lines
  996–1009 shows that ladder and its labour hours to the agent with note
  "scouting itself charges no weed tool cost and books no work".
- `src/farmbench/engine/agronomy.ts#weedCompletionCharges` lines 810–835 charges
  an `operation:'weed'` order by `weedPassChargeCents(tool, acres)` for a
  weeder/hoe, but a `spray_field` order by
  `pestTreatmentChargeCents(profile, acres)` — e.g. waterhemp 1,800¢/ac
  (`src/farmbench/engine/pests.ts#PEST_PROFILES.waterhemp`), not the advertised
  2,800¢/ac. The 2,800¢ row is reachable only if an `operation:'weed'` order
  carries a `configuredAttachmentId` containing "herbicide", which no public
  work-order tool produces (only weeder/hoe are recognized).
- `src/farmbench/engine/crop-operations.ts#applySprayWorkOrderCore` lines
  943–969 separately debits the chemical inventory value at completion, so the
  true chemical cost is profile charge + product litres, not the flat ladder row.
- A `grep` of `labourHoursPerAcre` across `src/farmbench/**` finds only the
  constant, the catalog row builder and the scouting readout: no settlement
  caller. Actual labour hours/wages come from the scheduler/crew capacity,
  while fuel/wear are scaled by tillage policy in
  `src/farmbench/engine/scheduler/index.ts` lines 2545–2571.

**Why it matters:** the persona's whole edge is pricing mechanical control
against chemistry. The readout it is given (2,800¢/ac herbicide, fixed labour
hours) is not the posted charge, so a season plan built on it is miscalibrated.

**Exact fix (single-authority option):**
1. `src/farmbench/engine/agronomy.ts#weedCompletionCharges` — for a completed
   `spray_field` whose guild is `weed`, charge the cost through the same ladder
   authority (`weedPassChargeCents('herbicide', order.acres)`), keeping the
   pest-profile price as an advisory explanation and the product-inventory
   debit separate; or, if profile pricing is intended to win, change
   `src/farmbench/tools/registry/field-work.ts#scout_field`'s `weedLadder` block
   to publish the state-derived settled basis (`treatmentCostCentsPerAcre` plus
   the catalog product price) and mark `labourHoursPerAcre` with
   `advisoryOnly: true`.
2. `src/farmbench/engine/application-constraints.ts#WEED_TOOL_ECONOMICS` — either
   remove the unreachable `herbicide` row from the charged ladder or document
   that it is a comparison proxy and align its number with the actual profile
   price; route published labour hours to a settlement consumer (scheduler
   capacity for weed orders) or label them explicitly advisory in the readout.

**Positive regression scenario:** on seed 1, a 10-acre herbicide spray posts a
`crop_protection` debit equal to the published ladder figure × acres (or the
readout reports the true profile+product basis); a 10-acre weeder pass posts
800¢/ac and its 0.4 h/ac appears in the labour/capacity ledger.

**Negative regression scenario:** caller-supplied `costCentsPerAcre`,
`labourHoursPerAcre` or `price` keys cannot change either posting; a work order
claiming `tool=herbicide` with no owned herbicide implement is refused
`VALIDATION_ERROR`; replaying the same completed order id posts no second weed
charge.

---

## F41-03 — Resistance gate is checked at booking but not at activation

**Severity: Medium** (rotation discipline bypassable through a queued order;
confirmed still open from the prior report)

**Evidence class:** source-verified.

**Current source:**
- `src/farmbench/tools/registry/field-work-resistance.ts#sprayThresholdBlock`
  (lines 118–269) is the only resistance gate; `grep` shows its only booking
  caller is `src/farmbench/tools/registry/field-work.ts#spray_field` line 418.
  The other callers are read-only advice (`#scout_field` line 777,
  `observability.ts#weedRiskView` line 446).
- `src/farmbench/tools/registry-work-order-activation.ts#activateOperationWorkOrder`
  re-checks legal label cuts, REI, weed-tool capability, fuel and machine
  capability, but contains **no** resistance call. It is the handler behind
  `activate_work_order` (scheduler group order 12).
- `src/farmbench/tools/registry-work-orders.ts#createSprayWorkOrder` returns
  `QUEUED` (with `enablingTool: order_input` or capacity recovery) while
  reserving no inventory; `spray_field.invoke` still wraps a `QUEUED` result with
  `withRecordedSprayMode`. Several same-mode orders can therefore be booked while
  resistance is below the 0.9 gate and activated later, after completed passes
  have pushed `fieldMoaResistance` past it.
- `DUPLICATE_SPRAY_WINDOW_DAYS` is 7, so a same-product repeat is legal after a
  week; the mode streak in `#fieldMoaResistance` continues to accrue.

**Why it matters:** the persona's advertised resistance gate can be bypassed by
booking ahead and activating later — exactly the queued-order pattern the tool
surface encourages when inventory or a certified operator is short.

**Exact fix:** in `src/farmbench/tools/registry-work-order-activation.ts#activateOperationWorkOrder`,
after the legal re-check (around line 727) and before resource binding, call
`sprayThresholdBlock(state, order.fieldId, effect.productId)` when
`order.effectData?.kind === 'spray_field'`, returning `{ state, code: blocked.code,
data: blocked.data }` when non-null. Apply the same check to resume/auto-resume
paths in `src/farmbench/engine/scheduler/carry-over.ts` and
`src/farmbench/engine/scheduler/index.ts` that bind a previously queued spray.
Keep `scout_field` as the enabling tool and preserve `RESISTANCE_LIMIT`.

**Positive regression scenario:** seed 1, book two `herbicide-broadleaf`
sprays while resistance is 0.2; complete enough intervening same-mode passes for
`fieldMoaResistance` to reach ≥ 0.9; `activate_work_order` on the still-queued
second order returns `RESISTANCE_LIMIT` with no state change.

**Negative regression scenario:** a queued `herbicide-grass` (rotated mode)
order activates normally under the same resistance level; a refusal leaves
inventory, cash, work orders and ledger byte-identical.

---

## L-41-4 — Advisory seedbank projections use fixed assumptions and contradict each other

**Severity: Low** (advisory-only; no settlement consumer)

**Evidence class:** source-verified.

**Current source:**
- `src/farmbench/engine/soil.ts#projectWeedSeedbank` applies fixed defaults:
  `escapesPerSeason = 1` (+0.06 per event), `controlsPerSeason = 1` (−0.18 per
  event), `coverCrop = false`, each with `days = 1`.
- `src/farmbench/tools/registry/observability.ts#weedRiskView` lines 484–489
  calls it with `seasons: 3, escapesPerSeason: 1, controlsPerSeason: 0` →
  +0.06/season (seedbank always rises).
- `src/farmbench/engine/observe-alerts.ts#weedManagementAlerts` lines
  2530–2553 calls it with only `seasons: 1` → defaults controls=1 →
  −0.12/season (seedbank always falls), and publishes that as a
  "next-season forecast".
- Live math disagrees with both: `src/farmbench/engine/agronomy.ts` lines
  1481–1492 advances escape by 0.01/day (with `days = 1/4` per tick) and cover
  by −0.0125/day; completion control is multiplicative
  (`src/farmbench/engine/crop-operations.ts` lines 1186–1213 and
  `src/farmbench/engine/application-constraints.ts#mechanicalSeedbankAfter`).

**Why it matters:** the `get_field_status` weedRisk block and the observation
weed alert give the agent opposite advice from the same persisted seedbank, and
neither reflects a completed control pass. They are explicitly advisory
(`settlementInput: false`, `forecast: true`), so this is localized drift, not a
broken settlement path. This is the "still open (Low)" item in the prompt's
current implementation notes, re-derived from current source.

**Exact fix:** in `src/farmbench/tools/registry/observability.ts#weedRiskView`
and `src/farmbench/engine/observe-alerts.ts#weedManagementAlerts`, derive
`escapesPerSeason`/`controlsPerSeason`/`coverCrop` from the persisted stand and
completed work orders (`field.cropStand?.cropId`, `weededRecently`, completed
spray/weed passes) through one shared helper; or expose the fixed assumption in
the response (`basis: 'fixed-escapes-1-controls-0'`) and make both call sites use
identical parameters. If the math should match completion, extend
`src/farmbench/engine/soil.ts#projectWeedSeedbank` to accept per-event efficacy
instead of the hard-coded 0.18.

**Positive regression scenario:** a field with a completed weeding pass projects
a strictly lower next-season seedbank than the same field without one, and
`get_field_status` and `get_observation` publish the same projected value for
the same field/day.

**Negative regression scenario:** a high seedbank with no control event never
projects a decline; both advisory reads leave `field.weedSeedbank` and the ledger
unchanged (they remain `settlementInput: false`).

---

## L-41-5 — Missing-implement weed order names a read tool as the enabling path

**Severity: Low** (localized enabling-tool drift)

**Evidence class:** source-verified.

**Current source:**
- `src/farmbench/tools/registry-work-orders.ts#resolveOperationSeams` lines
  760–778 refuses `tool=weeder|hoe` when no owned implement matches and returns
  `enablingTool: 'get_machinery_status'` with an `ownedImplements` list.
- The real enabling path is `buy_machine` followed by `configure_machine`
  (`src/farmbench/tools/registry/machinery-configure.ts#configureMachineToolEntry`),
  because the opening fleet
  (`src/farmbench/catalog/data/equipment.json#starting_fleet`) has no implement
  with `capabilities: ['weed']`, and
  `src/farmbench/engine/scheduler/machine-capability.ts#machineCapabilityVerdict`
  lines 565–589 requires a tractor-mounted weed-capable attachment at activation.

**Why it matters:** a correct agent that starts a weed order on the opening farm
is told to read machinery status; the read does not purchase or attach the
implement, so the loop stalls one step longer.

**Exact fix:** in `src/farmbench/tools/registry-work-orders.ts#resolveOperationSeams`,
set `enablingTool: 'buy_machine'` when no owned implement matches the requested
tool, and `enablingTool: 'configure_machine'` when a matching owned implement
exists but is not attached to the bound power unit; keep `ownedImplements` as
diagnostic data. Mirror the code in
`src/farmbench/engine/observe-alerts.ts` enabling-tool coverage if a notice is
emitted.

**Positive regression scenario:** fresh seed 1 opening, call
`start_work_order operation=weed tool=weeder fieldId=F-001`; expect
`VALIDATION_ERROR` with `enablingTool: 'buy_machine'`. After `buy_machine` +
`configure_machine`, the same call returns `OK`/`QUEUED` and
`activate_work_order` binds the implement successfully.

**Negative regression scenario:** `tool=hoe` with no owned row hoe is still
refused (no free tool synthesis); the refused call leaves `workOrders`, cash and
inventory unchanged; a caller-supplied implement id that is not owned is also
refused.

---

## F41-04 — `advanceWeedSeedbank` mixes per-day and per-event control units

**Severity: Low** (API unit drift; confirmed still open from the prior report)

**Evidence class:** source-verified.

**Current source:** `src/farmbench/engine/soil.ts#advanceWeedSeedbank` lines
1271–1279 scales `growth` and `cover` by `days` but applies `control = 0.18` as a
flat per-call term. A caller batching four days into one `controlled: true` call
gets one control credit; four daily calls get four. Today the only
`controlled: true` caller is `#projectWeedSeedbank`, which uses `days = 1` per
event, so no live state is mispriced; the live Night caller passes
`controlled: false` with `days = 1/4`.

**Why it matters:** the helper is exported on the public engine surface and its
units invite a future batched caller to under-control the seedbank. This is the
per-tick-versus-per-day unit check required by the prompt.

**Exact fix:** in `src/farmbench/engine/soil.ts#advanceWeedSeedbank`, either
multiply the control term by `days` for consistency with growth/cover, or keep
it per-event but rename the input to `controlEvents` and document the unit in the
JSDoc and in `lat.md/crops.md#Soil` (documentation change is for a later,
non-audit pass). Adjust `#projectWeedSeedbank` only if the chosen unit changes.

**Positive regression scenario:** `advanceWeedSeedbank({ current: 0.5, days: 4,
escaped: false, controlled: true, coverCrop: false })` equals four successive
daily controlled calls, before clamping.

**Negative regression scenario:** `days: 0` returns the clamped current seedbank
unchanged; a negative or non-finite `days` still throws `RangeError`.

---

## Resolved since prior audit

Both items below appear in the prompt's "Current implementation notes
(post-remediation)" and were re-derived from current source; they are historical
leads closed by source evidence, not runtime claims.

| Id | Prior claim | Current source verdict |
| --- | --- | --- |
| **L-41-3** | `projectWeedSeedbank` had no live caller; seedbank projection was unwired. | **Resolved (source-verified).** `src/farmbench/tools/registry/observability.ts#weedRiskView` calls `projectWeedSeedbank` and is returned by `get_field_status` (order 1.5, phase `'*'`). The result is advisory (`advisory: true`) and posts no settlement. Assumptions remain wrong — now tracked as L-41-4. |
| **M-41-1** | Weed-pass charges deduped on memo substrings, so duplicate completion could bill twice. | **Resolved (source-verified).** `src/farmbench/engine/agronomy.ts#weedChargeOrderTag` produces `weed-pass-order:<orderId>`; `#ledgerRecordsWeedOrder` checks `posting.orderIds`; `#withWeedOrderTags` stamps all completed order tags onto the single `crop_protection`/`cash` posting built by `src/farmbench/engine/agronomy-charges.ts#settleAgronomyCharges`. No memo text is consulted. |

The prior report was tracked in git HEAD (`01-orientation.md` … `07-profit.md`,
`README.md`, `findings-and-fixes.md`, `verification.md`) but absent from the
working tree at the start of this audit; it was consulted only after the
source-first findings above were formed, solely to preserve finding IDs. Its
`F41-02` is reported here as `L-41-4`; `F41-03` and `F41-04` are retained under
their original IDs. The prompt's `L-41-3`/`M-41-1` belong to an earlier revision
and are not reused.
