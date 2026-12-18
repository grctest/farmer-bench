# Findings and fixes

Every finding was re-derived from current source in this audit. Status labels:
`source-verified` (read from current code), `committed-artifact` (dated artifact), never
`runtime-probed` (no probe was authorized). Crosswalk labels such as H-36-1/H-36-2 come from
the audit prompt's implementation notes and are used for continuity only, not as evidence.

Evidence basis for every row: seed: none drawn (source-only audit; no dispatcher probe authorized) · rulesetId: realism_v1 · opening scenario: standard · horizon: 365 days (1,460 ticks)

Severity counts: Critical 1 · High 12 · Medium 9 · Low 4. (SHF-21 is High and is kept beside the schema findings for readability rather than renumbered.)

---

## SHF-01 — Second sprayer registration destroys persisted contamination and boom-spill state

- **Severity:** Critical (state corruption)
- **Evidence:** source-verified · `src/farmbench/engine/sprayer-hygiene.ts#registerSprayer`
  (lines 215–224) constructs the replacement seam as
  `{ machines, rinsate, notices, storage, contaminationByField }`. It omits
  `contaminationByMachine` and `boomSpills` from the spread, so registering a second machine
  silently deletes the per-machine contamination map and every boom-spill record.
  `assertSprayerHygieneState` does not validate either field, so the loss is not caught.
- **Exact fix:** in `registerSprayer`, spread the existing seam first:
  `withHygiene(state, { ...(current ?? { machines: [], rinsate: [], notices: [], storage: [], contaminationByField: {} }), machines: [...machines, { machineId }] })`.
  Optionally extend `assertSprayerHygieneState` to validate `contaminationByMachine` keys
  against registered machines.
- **Regression, positive:** register `M-001`; complete an unclean-override spray that records
  a per-machine debit on `F-001`; register `M-002`; assert
  `contaminationByMachine['M-001']['F-001']` is still present and `manage_sprayer clean
  M-001` still clears the field debit.
- **Regression, negative:** on a fresh farm, register `M-001` then `M-002`; assert both are
  listed, `rinsate`/`notices`/`storage` are empty arrays (not `undefined`) and the state
  invariant passes.

## SHF-02 — Unregistered machines bypass hygiene, and hygiene has no economic reward

- **Severity:** High (advertised capability dead / economically exploitable)
- **Evidence:** source-verified · `src/farmbench/engine/sprayer-hygiene.ts#changeoverReason`
  returns `undefined` when the machine is absent from `hygiene.machines`;
  `#recordSprayResidue` returns the input state for unregistered machines. Registration is
  opt-in and there is no NAV/scoring bucket for hygiene
  (`src/farmbench/engine/scoring.ts#computeNav`, `#scoreFarmRun`). An agent that never
  registers pays nothing, loses nothing, and skips every gate; an agent that registers can
  only pay cleanout/rinsate/storage costs and take contamination risk.
- Crosswalk: the prompt's note "an unregistered sprayer skips the changeover gate".
- **Exact fix:** in `src/farmbench/tools/registry-work-orders.ts#createSprayWorkOrder`, before
  the changeover check, require the resolved sprayer identity to be registered when a
  machine id is supplied:
  `if (!isSprayerMachineRegistered(state, sprayerMachineId)) return { state, code: 'ENABLING_TOOL_REQUIRED', data: { machineId: sprayerMachineId, enablingTool: 'manage_sprayer register' } };`
  and apply the same gate in `activateOperationWorkOrder` (see SHF-03) so omitting the id at
  booking cannot bypass it. Optionally give hygiene a positive scoring or standing signal so
  participation is not strictly dominated.
- **Regression, positive:** attempt `spray_field` with a sprayer that was never registered →
  refused with `enablingTool: manage_sprayer register`; register it → the same call proceeds.
- **Regression, negative:** a run with no hygiene seam and no machine id must behave exactly
  as before (standard no-op hash unchanged).

## SHF-03 — Changeover is never re-checked at activation/resume, and is bypassable by omitting the machine id

- **Severity:** High (core compliance bypass)
- **Evidence:** source-verified · `changeoverReason` is referenced only from
  `src/farmbench/tools/registry-work-orders.ts#createSprayWorkOrder` (grep across
  `src/farmbench`). `src/farmbench/tools/registry-work-order-activation.ts#activateOperationWorkOrder`
  re-runs `checkStandardSprayBlocks` for spray (lines ~697–728) but never the changeover. A
  queued order can therefore bind a machine that acquired an incompatible residue after
  booking, complete, and have `recordSprayResidue` overwrite the old residue with no
  contamination roll (`uncleanOverride` is false).
- **Exact fix:** in `activateOperationWorkOrder`'s spray branch, after the label-block check:
  `const changeover = sprayChangeoverRefusal(state, machineId, order.effectData.productId); if (changeover !== undefined && order.effectData.uncleanOverride !== true) return refuse(changeover.code, { id, machineId, enablingTool: changeover.enablingTool });`
  Import `sprayChangeoverRefusal` from `../engine/sprayer-hygiene.ts`.
- **Regression, positive:** book spray A (mode X) with machine `M-001` while it is capacity-queued;
  complete spray B (mode Y) on `M-001`; activate A → `UNCLEANED_CHANGEOVER`;
  `manage_sprayer clean M-001`; activate A → OK.
- **Regression, negative:** book and activate a same-mode follow-up on a dirty machine → no
  changeover refusal.

## SHF-04 — `uncleanOverride` and the contamination roll are silent

- **Severity:** High (materially misleading / hidden state)
- **Evidence:** source-verified · `createSprayWorkOrder` accepts `uncleanOverride` and stores it
  on `WorkOrderEffectData` without a warning (`src/farmbench/tools/registry-work-orders.ts`,
  lines ~2026–2035 and ~2294). At completion
  `src/farmbench/engine/crop-operations.ts#applySprayWorkOrder` calls `recordContamination`
  (lines 1361–1370), which either returns the state unchanged (55%) or adds a debit with no
  notice. The booking result never says the override was accepted, and no notice says
  contamination occurred.
- **Exact fix:** in `createSprayWorkOrder`, add
  `warnings.push('unclean_override:contamination_risk')` when the override is used; in
  `applySprayWorkOrder`, compare the state before/after `recordContamination` and, on a
  change, append `NOTICE-SPRAY-CONTAMINATION-<order.id>` with the field, machine, debit and
  `enablingTool: 'manage_sprayer clean'` (and optionally record a `spray_label` violation).
- **Regression, positive:** choose a seed/day where the Bernoulli roll hits; complete an
  override spray → notice appears, `manage_sprayer status` shows the debit, and the efficacy
  multiplier is below 1.
- **Regression, negative:** override spray on a roll that misses → no notice and no debit.

## SHF-05 — `RESIDUE_REFUSAL` is dead code: severe residue never refuses any outlet

- **Severity:** High (advertised capability dead / major compliance gap)
- **Evidence:** source-verified · `src/farmbench/engine/sprayer-hygiene.ts#sprayResidueRefusal`
  and `#RESIDUE_REFUSAL` have no caller anywhere in `src/` or `tests/` (grep). The doc
  `lat.md/compliance-trade.md` states that severe spray residue refuses every outlet with
  `RESIDUE_REFUSAL` via `sprayResidueRefusal`, resolving through `manage_sprayer clean`.
  No lot carries a sprayer-contamination stamp, and `lotConsumptionBlock` reads only the
  food-safety residue test, grade holds and traceability.
- **Exact fix:** (a) stamp harvest provenance (`sourceFieldId`, `sprayerMachineId`,
  `contaminationShare`) on the lot in
  `src/farmbench/engine/crop-completion-harvest.ts#applyHarvestCompletion`; (b) in
  `src/farmbench/engine/food-safety.ts#lotConsumptionBlock`, call `sprayResidueRefusal` with
  that provenance before the residue test; (c) call it from `settle_elevator` and `haul_load`
  as well. If the product decision is not to implement it, remove the claim from
  `lat.md/compliance-trade.md` and delete the dead helper.
- **Regression, positive:** record a contamination debit above 0.1 on field `F-001`/machine
  `M-001`; harvest `F-001`; attempt `sell_spot` → `RESIDUE_REFUSAL` with
  `manage_sprayer clean`; clean → the sale proceeds.
- **Regression, negative:** an uncontaminated harvest sells exactly as before.

## SHF-06 — Elevator settlement skips the shared lot hold/residue gate

- **Severity:** High (major compliance gap / sale parity)
- **Evidence:** source-verified · `src/farmbench/tools/registry/logistics.ts` `settle_elevator`
  checks `assertLotSaleable` (moisture/bushel), lien status, graded-lot shelf life and buyer
  standing, but never `lotConsumptionBlock`/`sharedOutletLotBlock`. `haul_load` (same file)
  has no hold gate either. A lot with a failed residue test, an active grade hold or an
  unsound-lot stamp can therefore be hauled and settled at the elevator even though
  `sell_spot`, `sell_product`, `sell_direct`, donation and collateral refuse it.
- **Exact fix:** in the `settle_elevator` invoke, after resolving `lot` and before pricing:
  `const hold = lotConsumptionBlock(lot, state.clock, { ...(context?.seed === undefined ? {} : { seed: context.seed }), requireTraceability: residueTestRequired(lot.productId) }); if (hold !== null) return { state, code: hold.code, data: { lotId, enablingTool: hold.enablingTool } };`
  Apply the same check in `haul_load`.
- **Regression, positive:** a lot with a persisted failed residue result → `settle_elevator`
  refuses with the hold code and no cash moves.
- **Regression, negative:** a clean lot settles exactly as today (same ticket, cents and
  ledger entry).

## SHF-07 — Pollinator notices accept an invented apiary and ignore apiary identity

- **Severity:** High
- **Evidence:** source-verified · `src/farmbench/engine/sprayer-hygiene.ts#notifyPollinators`
  (lines 771–801) validates only that the field exists; `apiaryId` is stored verbatim and no
  consumer reads it. `#pollinatorNoticeActive` (lines 862–879) matches only `fieldId`.
  The real apiary identity is `state.apiary[].colony.id` plus `state.apiarySeams[]`
  (`colonyId` → optional `fieldId`), validated by
  `src/farmbench/engine/state/invariants-foundation.ts#assertApiarySeams`.
- Crosswalk: the prompt's H-36-1 (still open).
- **Exact fix:** in `notifyPollinators`, resolve `apiaryId` against live colony ids (and/or
  `apiarySeams`) and refuse `UNKNOWN_ID` with `enablingTool: 'manage_bees'` when it does not
  exist; when a seam names a field, require it to match the notified field. In
  `pollinatorNoticeActive`, require at least one colony named by the notice to still exist
  (and still sit on the field when a seam says so).
- **Regression, positive:** `notify apiaryId='B-999'` → `UNKNOWN_ID`; `notify` a real colony on
  `F-001` → active for 30 days; sell/move that colony → the notice stops covering `F-001`.
- **Regression, negative:** a real colony on `F-001` still yields one active notice without
  double-counting.

## SHF-08 — Stored pesticide is unlinked to spray inventory and never consumed

- **Severity:** High
- **Evidence:** source-verified · `inventoryPesticide` charges cash and appends a
  `PesticideStorageRecord`; it creates no inventory lot and consumes nothing.
  `applySprayWorkOrderCore` consumes `state.inventory` lots for the same product
  independently, and `storageEfficacyFactor` applies to every spray of that product id,
  weighted by stored litres, regardless of which lot was consumed. Storage records have no
  unique id and no removal path.
- Crosswalk: the prompt's H-36-2. Re-derived status: the "free" part is fixed (the tool now
  prices at the catalog base price), the "unlinked" part remains.
- **Exact fix:** either (a) make storage the input seam: require a matching storage record to
  spray, draw it down FIFO by expiry for the consumed litres in
  `applySprayWorkOrderCore`, and have `storageEfficacyFactor` price only the litres drawn; or
  (b) decouple efficacy from storage entirely and remove the `inventory` action's efficacy
  effect. Add a unique record id and a removal/disposal action in either case.
- **Regression, positive:** store 10 L of `fungicide-generic`; spray 4 L → the record shows
  6 L remaining and efficacy reflects the 4 L drawn.
- **Regression, negative:** no storage record → `storageEfficacyFactor` is exactly 1 and the
  spray settles unchanged.

## SHF-09 — Pesticide expiry is truncated to the current crop year

- **Severity:** High (advertised 365-day shelf life unusable; year rollover fails)
- **Evidence:** source-verified · `inventoryPesticide` sets
  `expiryYearIndex: clock.yearIndex` and
  `expiryDay: Math.min(365, clock.day + Math.max(1, Math.floor(shelfLifeDays)))`
  (`src/farmbench/engine/sprayer-hygiene.ts`, lines 835–845). Storing on day 300 with the default
  365-day shelf life expires on day 365 (65 days). `storageEfficacyFactor` and the invariant
  both use this within-year shape.
- **Exact fix:** compute on the absolute-day axis:
  `const expiryAbs = clock.yearIndex * 365 + clock.day + Math.max(1, Math.floor(shelfLifeDays)); expiryYearIndex: Math.floor((expiryAbs - 1) / 365), expiryDay: ((expiryAbs - 1) % 365) + 1`.
- **Regression, positive:** store on day 300 with `shelfLifeDays: 180` → expiry is day 115 of
  the next year, and efficacy is 1 on day 5 of that year.
- **Regression, negative:** store on day 100 with 30 days → expiry day 130, same year.

## SHF-10 — Hidden strict default and two disagreeing label-policy taxonomies

- **Severity:** High (materially misleading)
- **Evidence:** source-verified · `src/farmbench/tools/work-order-label-checks.ts#strictLabelPolicy`
  returns `true` when no policy is configured (lines 311–322); no code writes
  `runConfig.labelPolicy` or `legal.labelPolicy` (grep). The `spray_field` description says
  "Label mode: standard prices ... pass strict to hard-block", and
  `src/farmbench/engine/application-constraints.ts#sprayLabelPolicy()` publishes
  `mode: 'standard'` by default. The published standard set hard-blocks
  POLLINATOR/MAX_RATE/RUP_UNCERTIFIED/INVERSION
  (`#COMPLIANCE_CRITICAL_LABEL_REASONS`), while the tool's standard branch blocks only
  `#BLOCKING_LABEL_REASONS`; the two only agree under strict. A caller's `strict: false`
  cannot relax the gate. With farm colonies on a flowering field, `POLLINATOR` blocks a bloom
  spray before a pollinator notice can help.
- **Exact fix:** choose one policy. To match the documented default,
  `strictLabelPolicy` should `return configured === 'strict'` and
  `isBlockingLabelReason` should derive from `sprayLabelPolicy(mode)` rather than a parallel
  set. To keep strict as the default, change the `spray_field` description,
  `sprayLabelPolicy()`'s default and `lat.md` to say so, and honour `strict: false`. Document
  that a pollinator notice does not waive the label POLLINATOR restriction.
- **Regression, positive:** default run + bloom + farm colonies → the result matches the
  published policy (priced warning/violation under standard, `LABEL_VIOLATION` only under
  strict).
- **Regression, negative:** explicit `strict: false` under a strict run produces the standard
  outcome, and explicit `strict: true` still blocks.

## SHF-11 — Caller can zero the label buffer requirement

- **Severity:** High (caller-trusted hard gate)
- **Evidence:** source-verified · `src/farmbench/tools/work-order-planning.ts#sprayLegalContextWithBuffer`
  takes `bufferMRequired`/`zoneBufferM`/`requiredBufferM` straight into `bufferM`, and
  `src/farmbench/tools/work-order-label-checks.ts#checkZoneSprayBlocks` replaces the label's
  buffer with it (`bufferM: input.legal.bufferM`). Passing `bufferMRequired: 0` makes
  `bufferMet` always true when a distance is known.
- **Exact fix:** in `checkZoneSprayBlocks`, use
  `bufferM: Math.max(baseLabel.bufferM ?? 0, input.legal?.bufferM ?? 0)` (a caller may raise,
  never lower). Keep the derived distance authority as is.
- **Regression, positive:** field 5 m from the creek, label buffer 15 m, call with
  `bufferMRequired: 0` → still `BUFFER` blocked.
- **Regression, negative:** call with `bufferMRequired: 25` on a 20 m field → no `BUFFER`
  block (stricter requirement satisfied).

## SHF-12 — `MACHINE_NOT_FOUND` is an unregistered result code and becomes a harness error

- **Severity:** High (ordinary agent mistake scored as harness fault)
- **Evidence:** source-verified · `registerSprayer` returns `MACHINE_NOT_FOUND` for an unknown
  machine id (`src/farmbench/engine/sprayer-hygiene.ts`, line 202), and that literal appears
  nowhere else. `isKnownToolCode` (`src/farmbench/tools/tool-codes.ts`) does not include it,
  so `src/farmbench/runner/dispatcher.ts#invokeToolCore` converts the result to
  `HARNESS_ERROR`, pushes a harness error and can fail the attempt.
- **Exact fix:** return `NOT_FOUND` (registered, domain rejection) with
  `enablingTool: 'get_machinery_status'`, or add `MACHINE_NOT_FOUND` to
  `TOOL_RESULT_CODE_LITERALS` and `DOMAIN_REJECTION_CODES` in
  `src/farmbench/tools/tool-codes.ts`.
- **Regression, positive:** `manage_sprayer register machineId='M-999'` → rejected
  `MACHINE_NOT_FOUND` (or `NOT_FOUND`) with `harness: false` and no harness-error record.
- **Regression, negative:** a delivered opening sprayer still registers `OK`.

---

## SHF-13 — Rejected spray bookings commit recorded label violations

- **Severity:** Medium (destructive rejection)
- **Evidence:** source-verified · `createSprayWorkOrder` runs `applySprayLabelChecks` before
  `createOperationWorkOrder` and `maybeActivateCropWorkOrder`; later refusals
  (`resolveOperationSeams`, advice, activation codes such as `MACHINE_OUT_OF_SERVICE`,
  `NOT_CERTIFIED`, `PPE_REQUIRED`) return the already-flagged state
  (`src/farmbench/tools/registry-work-orders.ts`, lines 2255–2310).
- **Exact fix:** stop mutating in `applySprayLabelChecks`; return the reasons, store them on
  the order effect, and call `recordViolation` only when the order actually completes
  (`applySprayWorkOrder`) or when the booking succeeds. On any post-check refusal return the
  pristine input state.
- **Regression, positive:** bind a spray to an out-of-service machine → refusal and the
  violation count is unchanged; a successful spray still records its cut.
- **Regression, negative:** a spray with no cuts records nothing.

## SHF-14 — Lifetime record caps with no rotation or recovery

- **Severity:** Medium
- **Evidence:** source-verified · `MAX_RINSATE_RECORDS` 24, `MAX_STORAGE_RECORDS` 24,
  `MAX_POLLINATOR_NOTICES` 12 (`src/farmbench/engine/sprayer-hygiene.ts`) are enforced on append
  and nothing ever prunes them (no Night pass, no tool action, invariant only caps). A weekly
  rinsate program hits the cap in ~24 weeks and then `RECORD_CAP_EXCEEDED` forever.
- **Exact fix:** prune in the owner before append: keep the newest `MAX-1` records
  (`[...records, next].slice(-MAX)`), keep only unexpired pollinator notices, and drop expired
  storage records (or reset all three at the crop-year boundary in a Night pass). Keep the
  invariant cap as the structural backstop.
- **Regression, positive:** pre-fill 24 rinsate records, dispose once → succeeds, count stays
  24, oldest dropped, invariant passes.
- **Regression, negative:** a hand-crafted state with 25 records still fails the invariant.

## SHF-15 — Pollinator notice validity is year-scoped, truncating the 30-day window

- **Severity:** Medium
- **Evidence:** source-verified · `pollinatorNoticeActive` requires
  `notice.yearIndex === clock.yearIndex` in addition to the absolute-day window, so a day-350
  notice covers 15 days, not 30, and no notice spans the year boundary.
- **Exact fix:** delete the `notice.yearIndex === clock.yearIndex` condition; the
  `now >= start && now - start <= 30` arithmetic already handles year rollover.
- **Regression, positive:** notice filed day 350, checked day 10 of the next year → active.
- **Regression, negative:** checked day 381 absolute (day 16 next year) → inactive.

## SHF-16 — Boom-spill record/contain seam has no caller

- **Severity:** Medium (advertised capability dead)
- **Evidence:** source-verified · `recordBoomSpill`, `containBoomSpill` and
  `boomSpillContained` (`src/farmbench/engine/sprayer-hygiene.ts`, lines 440–527) are never
  called outside the module, yet `sprayerHygieneAlerts` reads `boomSpills` and
  `lat.md/compliance-trade.md` advertises boom spills recording per field and machine.
- **Exact fix:** expose `manage_sprayer` actions `record_boom_spill` and `contain_boom_spill`
  (machine + field args) over these helpers, or call `recordBoomSpill` from the spray
  completion path when a spill is rolled. Validate records in the invariant.
- **Regression, positive:** record a boom spill → high alert appears; contain it → alert clears;
  a second identical record is a no-op.
- **Regression, negative:** an unrelated machine/field pair gets no alert.

## SHF-17 — Illegal rinsate is strictly dominated, and its fine is misposted with no violation

- **Severity:** Medium
- **Evidence:** source-verified · `disposeRinsate` charges `RINSATE_DISPOSAL_COST_CENTS` on
  both branches; the illegal branch leaves residue in place and adds a 25% chance of a
  25,000-cent fine, posted through `pay` to `crop_protection` (not `fines`) with no
  `recordViolation` and no notice. The docs call it the "cheaper illegal path".
- **Exact fix:** either remove the illegal option and its doc claim, or make it genuinely
  cheaper (no lawful fee) while on detection posting the fine to `fines`, calling
  `recordViolation({kind:'spray_label'})` and emitting a notice with an enabling tool.
- **Regression, positive:** seeded detection on an illegal disposal → `fines` debit, one
  violation, one notice, residue retained.
- **Regression, negative:** legal disposal → `crop_protection` debit only, residue cleared,
  no violation.

## SHF-18 — Residue writer and efficacy reader use different machine identities

- **Severity:** Medium (hidden state)
- **Evidence:** source-verified · `applySprayWorkOrder` writes residue/contamination under
  `effectData.sprayerMachineId ?? order.machineId`, while `applySprayWorkOrderCore` reads
  contamination under `order.lastMachineId ?? order.machineId` and
  `agronomy-spray-efficacy.ts#sprayEfficacyForField` passes no machine at all (field roll-up).
  When `sprayerMachineId` names the implement and the order machine is the tractor, the write
  and read keys differ and per-machine isolation is lost.
- **Exact fix:** add one `sprayerIdentityFor(order, effectData)` helper and use it in the
  changeover gate, `recordSprayResidue`, `recordContamination` and the efficacy read; for the
  agronomy path, resolve the machine that will run the next pass (or publish per-machine
  factors and use the bound one).
- **Regression, positive:** contaminating machine M1 on field F while M2 is clean, then
  cleaning M1, leaves the field roll-up recomputed from M2 and the production efficacy equal
  for M2's next pass.
- **Regression, negative:** a single-machine farm has identical efficacy before and after the
  refactor.

## SHF-19 — Hygiene alerts lack enabling tools, expiry warnings and id dedupe

- **Severity:** Medium (agent friction / observability)
- **Evidence:** source-verified · `sprayerHygieneAlerts` returns only `id/kind/message/severity`.
  Residue and boom-spill alerts name no `enablingTool`; expired storage is alerted with the id
  `sprayerhygiene:expired:<productId>`, so two expired records of one product collide; there
  is no alert for a notice expiring, storage expiring soon, or a cap nearly full.
- **Exact fix:** add `enablingTool` (`manage_sprayer clean` for residue/boom,
  `manage_sprayer status`/disposal for storage), include a record index in storage alert ids,
  and add expiry and cap-proximity alerts.
- **Regression, positive:** a residue alert carries `manage_sprayer clean`; two expired
  storage records produce two distinct alert ids; cleaning removes both residue and the alert.
- **Regression, negative:** a clean sprayer produces no hygiene alerts.

## SHF-20 — Silent inventory shortfall at completion and a never-resetting annual rate cap

- **Severity:** Medium
- **Evidence:** source-verified · `applySprayWorkOrderCore` consumes `min(lot.quantity, remaining)`
  and never checks `remaining` before applying the full spray effect, so a lot depleted by a
  concurrent consumer (for example a contractor spray, which does not reserve inventory)
  leaves the spray fully effective while paying only for what was left. Separately,
  `field.sprayRateByProduct` accumulates forever: no year-boundary reset exists, so the
  annual maximum becomes a lifetime maximum across a multi-year run.
- **Exact fix:** after the inventory loop, if `remaining > 1e-9`, refuse or scale the effect
  and report a `partial` result instead of applying the full rate; reset `sprayRateByProduct`
  at the crop-year boundary (or key it by `yearIndex`).
- **Regression, positive:** deplete the reserved litres via a contractor pass, then complete
  the order → the result reports a shortfall and the effect is scaled/refused, not full.
- **Regression, negative:** a full inventory completes with the exact booked rate, and the
  first pass of the next year is not blocked by last year's annual cap.

## SHF-21 — Provider schema for `manage_sprayer` admits only a fraction of the handler arguments

- **Severity:** High (advertised capability dead for native callers)
- **Evidence:** committed-artifact + source-verified · `docs/reference/tools/field-work-17.json`
  lists only `action`, `chemical`, `extraStorageKg`, `hailRiskMultiplier`, `machine_id`,
  `moldRisk`, `storageBookedLb`, `verb`, `dry_run`. `src/farmbench/tools/registry.ts#fallbackInputSchema`
  narrows generated mutation schemas through `mutationToolArgKeys`, which keeps a key only
  when one of its words appears in the tool description. The `manage_sprayer` description never
  says field, product, quantity, shelf life, apiary or legal, so those handler arguments are
  dropped even though `TOOL_ARG_KEYS_BY_NAME['manage_sprayer']` contains them (generated
  `input-schema-fallbacks.json`). `manage_sprayer` has no `REQUIRED_TOOL_ARGS` entry to add
  them back. A native caller cannot express `notify` (field/apiary), `inventory`
  (product/quantity/shelf life) or `legal:false` for rinsate.
- **Exact fix:** add a handler-key map entry, e.g. in
  `src/farmbench/tools/input-schema-fallbacks.ts` `SPRAY_HANDLER_ARG_KEYS`:
  `manage_sprayer: ['fieldId','field_id','apiaryId','apiary_id','productId','product_id','quantityL','shelfLifeDays','legal']`
  (or extend the tool description to name those arguments). Regenerate the docs shard.
- **Regression, positive:** `exportToolSchemas()` for `manage_sprayer` contains `field_id`,
  `apiary_id`, `product_id`, `quantityL`, `shelfLifeDays` and `legal`.
- **Regression, negative:** an unrelated key not read by the handler stays absent from the
  schema.

## SHF-22 — Inventory shortfall reports `QUEUED` but persists no order

- **Severity:** Medium
- **Evidence:** source-verified · `createSprayWorkOrder` returns
  `{ state, code: 'QUEUED', data: { ..., workOrderStatus: 'queued', enablingTool: 'order_input' } }`
  when `requestedL + reservedL > availableL` (lines 2165–2180) without appending any work
  order. The tool description promises "otherwise the order is QUEUED and must be activated".
  `QUEUED` maps to the accepted `queued` status, so the agent believes an order exists.
- **Exact fix:** either persist a queued order for the shortfall (with a paused reason naming
  `order_input`) or return a rejection such as `INSUFFICIENT_INVENTORY` with
  `enablingTool: order_input` and no `workOrderStatus: queued`.
- **Regression, positive:** an inventory shortfall returns either an existing order id or a
  rejection code, never a bare `QUEUED`; `get_work_orders` agrees.
- **Regression, negative:** sufficient inventory books `OK` with an order id.

---

## SHF-23 — Hygiene RNG coordinates lack year, phase and machine identity

- **Severity:** Low
- **Evidence:** source-verified · `recordContamination` calls
  `bernoulli(0.45, seed, 'spray.hygiene', clock.day, coordinate, 0)` with a coordinate that has
  no year; `disposeRinsate` uses the literal phase `'rinsate'` with no machine or year;
  `residueTestFromLot` keys by day and lot id only. The same calendar day repeats its draw in
  every year, and every machine shares the rinsate draw.
- **Exact fix:** include `clock.yearIndex` and the machine/field id in each coordinate, e.g.
  `contamination:${clock.yearIndex}:${machineId ?? 'unassigned'}:${fieldId}` and
  `rinsate:${clock.yearIndex}:${machineId}`.
- **Regression, positive:** the same day/machine/field in year 2 draws independently of year 1.
- **Regression, negative:** a replay of the same call within the same tick returns the same draw.

## SHF-24 — Sprayer-hygiene invariant leaves most of the seam unvalidated

- **Severity:** Low
- **Evidence:** source-verified · `src/farmbench/engine/state/invariants-extra.ts#assertSprayerHygieneState`
  checks the three collection caps, machine id uniqueness, residue product mode, storage shape
  and `contaminationByField` bounds. It does not validate rinsate/notice/boom-spill records,
  their id uniqueness, machine references, `contaminationByMachine` bounds, or the notice and
  boom-spill caps.
- **Exact fix:** extend `assertSprayerHygieneState` with unique ids per collection, known
  machine ids, `0..0.2` bounds for every `contaminationByMachine` entry, `1..365` days and
  `MAX_POLLINATOR_NOTICES`/`MAX_BOOM_SPILL_RECORDS` caps.
- **Regression, positive:** a duplicate rinsate id or an out-of-range machine contamination
  throws `TypeError`.
- **Regression, negative:** the canonical empty and populated seams pass.

## SHF-25 — Registration accepts any machine; dead cleanout constants; stale product-count comment

- **Severity:** Low
- **Evidence:** source-verified · `registerSprayer` only checks that the machine exists and is
  delivered, so a grain truck can be registered as a sprayer. `CLEANOUT_LABOUR_HOURS` and
  `CLEANOUT_WATER_LITRES` (`src/farmbench/engine/sprayer-hygiene.ts`) are referenced only by
  the operator dashboard projection (`src/_elysia/app/src/sessions/observation.ts`); the
  engine's `cleanSprayer` consumes neither owner hours nor water and charges only the flat
  4,000 cents. The `PRODUCT_MODE` doc comment says "four" products while the table has five
  entries.
- **Exact fix:** at the tool layer, require the catalog machine capability `spray` (or an
  equipment id containing `sprayer`) before registration; either consume the labour/water
  constants in `cleanSprayer` (owner hours, water) or label them display-only in the source;
  correct the comment.
- **Regression, positive:** registering `grain_truck_25t` is refused with an enabling tool;
  registering `sprayer_pull_60ft` succeeds.
- **Regression, negative:** an existing registered machine is refused as a duplicate, not
  silently re-added.

## SHF-26 — Advisory honesty: silently ignored stage window and a silent no-seed stop check

- **Severity:** Low
- **Evidence:** source-verified · `STAGE_WINDOW` is in neither blocking set and has no entry in
  `violationKindForLabelReason`, so an out-of-window `fungicide-blight` pass books with no
  warning and no violation. `getSprayStopStatus` returns
  `breach: { breached: false, reasons: [] }` when `context.seed` is undefined instead of
  disclosing that the check did not run.
- **Exact fix:** add `STAGE_WINDOW` to `violationKindForLabelReason` and the warning map (and
  decide whether it blocks); in `getSprayStopStatus`, return
  `stopRuleChecked: false, reason: 'seed_unavailable'` when no seed is present.
- **Regression, positive:** a blight fungicide outside its stage window produces a warning or
  violation; a no-seed stop check reports `stopRuleChecked: false`.
- **Regression, negative:** an in-window pass and a seeded check behave as today.
