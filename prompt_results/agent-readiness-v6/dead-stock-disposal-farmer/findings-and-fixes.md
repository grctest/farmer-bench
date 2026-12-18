# Findings and fixes — dead-stock and disposal farmer (v6 re-audit)

Verdict: **Partially functional.** The disposal duty, Night compounding and sale refusal are live and settle through the ledger, but the agent cannot select the cheap method on the primary tool, the deadlines it reads disagree with the ones that settle, and inspection is split between two Night authorities. No runtime probe was executed, so no runtime success is claimed.

Severity scale (per prompt): **Critical** core-loop blocker/state corruption/harness crash/money mint; **High** advertised capability dead, materially misleading, economically exploitable, or major compliance gap; **Medium** partial mechanic, hidden state, material agent friction; **Low** localized schema/document/helper drift.

Counts: **0 Critical, 0 High, 5 Medium, 4 Low.**

---

## DS-02 [Medium] Disposal deadline surfaces name tools that cannot dispose

**Where:**
- `src/farmbench/engine/observe-views.ts#buildSalesObservationSlices:1615` — `enablingTool: 'manage_livestock'`.
- `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleEnablingTool:134` — `DEADSTOCK_NOT_SALEABLE → 'manage_livestock action:depopulate'`.
- `src/farmbench/engine/predation.ts#advancePredationNight:1044-1045` — `DEAD_STOCK_OVERDUE` notice → `manage_predation` (requires an opt-in seam).
- `src/farmbench/tools/livestock/lifecycle-verbs.ts#LIFECYCLE_VERB_GUIDE` — no `dispose` verb.
- `src/farmbench/tools/livestock/registry-livestock.ts#MANAGE_LIVESTOCK_ACTIONS:3597-3629` — no `dispose` action; `depopulate` destroys live head.

**Why:** the only herd disposal that both clears the compounding clock and retires dead individual rows is `husbandry_task task=dispose`. An agent following the observation row reaches `manage_livestock`, which has no dispose action; following the sale refusal reaches `depopulate`, a destructive action gated on reportable disease. The refusal and the deadline are visible; the lawful recovery is not.

**Evidence class:** source-verified (all five sites read in this checkout).

**Fix:** introduce one exported constant `DISPOSAL_ENABLING_TOOL = 'husbandry_task task=dispose'` (with `manage_predation action=dispose` as the conditional alternative only when `herd.predation` exists) and use it at all four sites; add a `dispose` row to `LIFECYCLE_VERB_GUIDE` pointing at `husbandry_task`; keep `depopulate` for actual depopulation only.

**Regression — positive:** a herd with an outstanding death publishes `sales.disposal[].enablingTool = 'husbandry_task task=dispose'` and a `DEADSTOCK_NOT_SALEABLE` refusal whose `enablingTool` resolves to a registered tool with a `dispose` action; calling it clears the gate.
**Regression — negative:** with no outstanding death, no disposal hint is published and `manage_livestock action=dispose` is still rejected as unknown action.

---

## DS-04 [Medium] No read-only inspection preview; two Night authorities disagree on dead stock and can double-post

**Where:**
- `src/farmbench/engine/automation.ts#advanceWasteInspectionNight:452-542` (called by `runNightAutomations:558`) — builds `missed` from `container_return` and `spill_cleanup` only; never `dead_stock`; `payOrAccrue` at `:506-521` has no once-key and no `pollutionRiderFor`; notice at `:525-540` uses `uniqueNoticeId`.
- `src/farmbench/engine/waste-system.ts#advanceWasteNightTick:487-798` (called from `src/farmbench/engine/finance/lending-night.ts:168`) — dead-stock block at `:679-755` uses `disposes >= deaths.length`, fixed `deadStockDeadlineHours(0.5)` and the oldest death, and includes `dead_stock`.
- `src/farmbench/engine/waste-system.ts#wasteInspectionOutcome:1079-1117`, `#sampleWasteDutiesForInspection:884-907` — pure, Night-only callers.
- `src/farmbench/tools/registry/operations.ts#get_waste_status:74-194` — no inspection preview, no deadstock deadline.

**Why:** a single carcass is a missed 22,000c `dead_stock` duty on the finance path and invisible on the scheduler path. A single uncontained spill posts full `outcome.liabilityCents` every Night on the automation path (no once-key, no rider) plus the capped, once-keyed accrual on the finance path, and emits two `WASTE_INSPECTION` notices for one night. There is no public read that runs the seeded sample before the Night charge, so an agent cannot see what an inspector will see.

**Evidence class:** source-verified for the split, the duplicate posting's absence of an once-key, and the Night-only callers; runtime posting was **not** re-probed.

**Fix:**
1. Add one authority `deadstockOutstandingForHerd(herd, clock)` returning `{oldestOrdinal, count, deadlineHours, hoursElapsed, overdue}` from `pairedDisposalClear` and `deadStockConditionSeverity`, and call it from `staleDisposalClock`, `advanceWasteNightTick`, `deadStockDisposalGate`, `disposalClock` and `buildSalesObservationSlices`.
2. Remove the liability posting from `advanceWasteInspectionNight` (keep it as a read) or key it with `wasteChargeOnceKey('waste-inspection-liability', ...)` and pass `pollutionRiderFor(state)`; emit a single `WASTE_INSPECTION` notice per night from one owner.
3. Add a read-only `preview_waste_inspection` tool (operations domain, phase `*`) that calls `wasteInspectionOutcome` with the same state-derived misses and seed coordinate the Night pass uses and writes no notice, ledger or inventory.

**Regression — positive:** with one overdue carcass and no waste seam, both Night passes agree on `dead_stock`; a preview tool reports the same sampled duties and missed count that the Night pass charges; one spill posts its liability once per night with rider applied.
**Regression — negative:** with no missed duty and no spill, neither authority posts a `WASTE_INSPECTION` notice or liability and the preview returns an empty sample.

---

## DS-05 [Medium] `husbandry_task` provider schema omits `method`, so the primary disposal path cannot choose the method

**Where:** `src/farmbench/tools/registry.ts#mutationToolArgKeys:392-413` and `#fallbackInputSchema:435-465`; `src/farmbench/tools/registry/animal-care.ts:677-690` reads `method`/`disposalMethod`; committed artifact `docs/reference/tools/livestock-4.json:9-219` shows the advertised property set without either key.

**Why:** `mutationToolArgKeys` keeps a generated property only when one of its words appears in the tool description/name/action. The `husbandry_task` description says "dispose" but never "method" or "disposal", so both keys are dropped from the provider-facing `inputSchema`. Dispatch validation still accepts `method` through the broad domain schema, so a caller who already knows the hidden key can use it — but a native tool-calling agent sees only `task`, `herd_id`, etc. and defaults to renderer (7,500c), never the cheaper compost (4,000c). `manage_predation` keeps `method` only incidentally, because its conditional-required `install` rule widens the property set.

**Evidence class:** source-verified (static schema derivation); committed-artifact corroboration, not proof of runtime behavior.

**Fix:** add the literal words `method` and `disposalMethod` plus the allowed values `render|compost` and the compost bedding prerequisite to the `husbandry_task` description, or give it a hand-written closed `inputSchema` declaring `task`, `herd_id`, `method`/`disposalMethod` with an `allOf` branch requiring `herd_id` and `task=dispose`; register `COMPOST_COLD` in `tool-codes.ts` if not already present.

**Regression — positive:** the exported `husbandry_task` schema contains `method` (or `disposalMethod`) and a call with `task=dispose, method=compost` on a herd with fresh bedding posts 4,000c and clears the clock.
**Regression — negative:** `method=bury` on `husbandry_task` is rejected with `VALIDATION_ERROR` and `allowed:['render','compost']`; omitting the key on a cold-pile herd returns `COMPOST_COLD` without charging.

---

## DS-06 [Medium] Compounding preview advertises a 2-day deadline while the live gate uses 1–3 days

**Where:** `src/farmbench/engine/livestock-husbandry.ts#disposalCompoundingPreview:1588-1622` (`deadlineDays: DISPOSAL_COMPOUND_DEADLINE_DAYS` at `:1603,1613`) versus `#staleDisposalClock:1548-1580` (`deadlineDays = deadStockDeadlineHours(severity)/24` at `:1572`); published by `src/farmbench/tools/registry/foundation.ts:432,476`.

**Why:** `deadStockConditionSeverity` maps healthy stock to a 24 h end and sick stock to a 72 h end, so compounding can start after 1 day. The preview tells the agent "2d deadline" regardless. An agent that trusts the readout can wait a day past the real deadline and be charged.

**Evidence class:** source-verified.

**Fix:** derive the preview's `deadlineDays` from the same helper used by `staleDisposalClock` — `deadStockDeadlineHours(deadStockConditionSeverity({healthPct: herd.healthPct, diseaseSeverity: herd.disease?.severity}))/24` — and keep `DISPOSAL_COMPOUND_DEADLINE_DAYS` only as the severe-end disclosure if desired; make the `note` quote the derived value.

**Regression — positive:** a healthy herd (`healthPct = 100`, no disease) shows `deadlineHours = 24` on `get_observation` and `deadlineDays = 1` on `get_herd_status`, and compounding begins the next Night.
**Regression — negative:** a sick herd (`disease.severity = 1`) shows 72 h / 3 days and no compounding charge inside that window.

---

## DS-07 [Medium] The 22,000c dead-stock inspection duty is unreachable from the canonical opening

**Where:** `src/farmbench/engine/waste-system.ts#advanceWasteNightTick:491-492` and `src/farmbench/engine/automation.ts#advanceWasteInspectionNight:458-459` both early-return when `extendedSystems.waste` is absent; `src/farmbench/engine/scenario.ts#buildStartingState` does not seed that seam; the seam is created only by `collect_waste`/`record_spill`/`contain_spill` in `src/farmbench/tools/registry/operations.ts:251,344,401`.

**Why:** a disposal-only farmer never has reason to call waste-collection or spill tools, so neither Night inspection authority ever runs and the `dead_stock` duty (22,000c, `waste-system.ts:114`) is never charged. Compounding, by contrast, runs unconditionally. The compliance consequence of neglected dead stock is therefore inconsistent: a compounding fine always, an inspection duty only after an unrelated waste action.

**Evidence class:** source-verified.

**Fix:** seed an empty `waste` seam (`spills: []`, no collection stamp) in `buildStartingState`, or move the dead-stock inspection block out of the `waste === undefined` early return in both Night passes so it reads death movements directly.

**Regression — positive:** on day 1 of an untouched opening, an overdue carcass produces a `dead_stock` duty charge and a `WASTE_INSPECTION` notice in the Night pass.
**Regression — negative:** with no deaths, no `WASTE_INSPECTION` notice or `dead_stock` duty posts even though the waste seam exists.

---

## DS-08 [Low] Stale "realism-gated" claims for unconditional disposal compounding

**Where:** `src/farmbench/engine/finance/lifecycle-night.ts:41` doc comment ("Advances T7 disposal compounding for this Night (realism-gated inside)") and `lat.md/livestock-systems.md#Disposal compounding and pen recovery actions:79,85` (flag gating, Night publication of `disposalCompoundingPreview`). `advanceDisposalCompounding` reads no ruleset and `enableDisposalCompounding` has no live reader.

**Why:** documented mechanics an agent plans around do not exist. Note this is **doc/comment drift only** (DS-03 is not reproducible); do not report the absent gate as an open functional defect.

**Evidence class:** source-verified against current code; `lat.md` prose is a historical lead.

**Fix:** change the comment to "Unconditional under the sole `realism_v1` ruleset; no ruleset flag is read" and correct the `lat.md` section to say the flag is declared/invariant-checked only and the preview is published by `get_herd_status`, not by the Night tick — or implement the flag in `disposalCompoundingNight` if gating is desired.

**Regression — positive:** the comment and `lat.md` agree with the live caller chain; a source check finds no reader of `enableDisposalCompounding` unless it is actually wired.
**Regression — negative:** if the flag is implemented, `enableDisposalCompounding: false` must produce zero compounding postings while a healthy preview remains visible.

---

## DS-09 [Low] `husbandry_task task=dispose` charges with no carcass and again on a later empty day

**Where:** `src/farmbench/tools/registry/animal-care.ts:586-603` (care charge before task record) and `:677-752` (method charge with no `deathOrdinals.length === 0` guard); `src/farmbench/engine/livestock-husbandry.ts#disposalClock:1454-1461` returns `DISPOSAL_ROUTINE` for no deaths.

**Why:** a pre-emptive or repeated disposal on a later day pays 2,500c care + 5,000c render (or 1,500c compost) and records a `dispose` task that cannot pair with any death. Same-tick repeats are already refused at `animal-care.ts:528-545`, so the leak is across days.

**Evidence class:** source-verified.

**Fix:** before `payCost`, compute death ordinals from `herd.movements` and return `PRECONDITION_FAILED` with `reason: 'no outstanding dead stock'` when none exist; charge only after this guard.

**Regression — positive:** a herd with one death is disposed once and the charge posts.
**Regression — negative:** a herd with no death movements returns `PRECONDITION_FAILED` with no ledger entry, no care task and unchanged cash.

---

## DS-10 [Low] `get_herd_status` sale eligibility reports withdrawal only

**Where:** `src/farmbench/tools/registry/foundation.ts:415-419` → `src/farmbench/engine/livestock-health.ts#checkLivestockSaleAllowed`; the write path uses `livestockSaleGate` (`livestock-sale-gate.ts:471-755`).

**Why:** the status row can say "eligible" while the authoritative gate refuses on deadstock, standstill, quarantine, clinical sickness or certificate grounds. An agent planning around the read is misled at the moment it matters.

**Evidence class:** source-verified.

**Fix:** call `livestockSaleGate(herd, ...)` in `get_herd_status`, publish its `code` and `enablingTool`, and retain the existing withdrawal sub-fields (`ticksRemaining`, `blockingTreatmentId`, `treatments`).

**Regression — positive:** a herd with an outstanding death shows `saleEligibility.allowed = false` with `DEADSTOCK_NOT_SALEABLE` and the disposal enabling tool.
**Regression — negative:** a herd with no treatments and no gate block stays eligible and keeps the withdrawal sub-fields empty.

---

## DS-11 [Low] Predation disposal records the duty but does not clear the deadstock sale gate

**Where:** `src/farmbench/engine/predation.ts#chooseDisposalMethod:746-779` (no `individuals` filter) versus `src/farmbench/tools/registry/animal-care.ts:775-789` (filters `status/healthStatus === 'dead'`); `src/farmbench/engine/livestock-sale-gate.ts:668-685`.

**Why:** predation kills are stamped as dead individuals (`predation.ts:957-959`). After `manage_predation action=dispose`, the compounding clock clears (DS-01 resolved) but the sale gate still sees the dead rows and refuses every livestock sale, even though the fee was paid. Only `husbandry_task` reopens the outlet.

**Evidence class:** source-verified.

**Fix:** extract a single `disposeDeadstock(state, herdId, method, clock)` helper that charges the chosen method's published price, calls `recordDisposalCareTask`, filters dead individual rows, and stamps `predation.disposalMethod` when a seam exists; call it from both handlers.

**Regression — positive:** after a predation kill, `manage_predation action=dispose` removes the dead rows and `livestockSaleGate` returns OK.
**Regression — negative:** with no predation seam, `manage_predation action=dispose` returns `NOT_FOUND` and leaves cash, individuals and notices unchanged.

---

## Resolved since prior audit (not open)

- **DS-01 — resolved.** `animal-care.ts#invoke` records the `dispose` duty via `recordCareTask` (`:603`), `predation.ts#chooseDisposalMethod` via `recordDisposalCareTask` (`:770`), and both feed `care.ts#pairedDisposalClear`. Verified at current symbols; not re-reported.
- **DS-02 — partially resolved.** The `disposal` observation slice exists with `deadlineHours`, `daysSinceDeath`, `enablingTool`; only the wrong `enablingTool` value remains and is reported above as DS-02.
- **DS-03 — not reproducible.** `advanceDisposalCompounding` reads no ruleset and no separate `standard` mode exists; the stale "realism-gated inside" text is reported only as doc drift (DS-08).
- **DS-04 — still open**, confirmed at `automation.ts#advanceWasteInspectionNight` and `waste-system.ts#advanceWasteNightTick` as described above.
