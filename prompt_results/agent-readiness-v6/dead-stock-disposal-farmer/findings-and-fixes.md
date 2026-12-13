# Findings and fixes

All findings are **source-verified** against current `src/farmbench`. Runtime behaviour **not re-probed**. Severity: Critical (core-loop blocker, state corruption, harness crash, money mint), High (advertised capability dead, materially misleading, economically exploitable, major compliance gap), Medium (partial mechanic, hidden state, material friction), Low (localized schema/document/helper drift).

## F1 - High - `manage_predation action=dispose` cannot be invoked

- Evidence: `src/farmbench/tools/registry/predation.ts#predationToolEntries` requires `method` in `render|compost|bury`; `method` is absent from `src/farmbench/tools/input-schema-fallbacks.ts#COMMON_TOOL_ARG_KEYS`/`TOOL_ARG_KEYS_BY_NAME` and from `VALIDATION_ARG_KEYS` in `src/farmbench/tools/registry.ts`; the dispatch schema for `livestock` is closed (`validationSchemaFor('livestock', true)`, `additionalProperties: false`).
- Impact: the entire predation disposal vocabulary (render/compost/bury at 1,800/400/600 cents) is dead; only the husbandry path remains.
- Fix: declare `method` and `disposalMethod` for `manage_predation` and `husbandry_task` in `TOOL_ARG_KEYS_BY_NAME`, and add `manage_predation: [{ actions: ['dispose'], groups: [['method']] }]` to `REQUIRED_TOOL_ARGS` (or give the dispose actions a hand-written `inputSchema` with an enum).
- Positive regression: register a herd, call `manage_predation action=dispose method=compost`; expect OK, 400 cents posted, a `dispose` care task, `predation.disposalMethod === 'compost'`, and the compounding preview cleared.
- Negative regression: `method=incinerate` returns `VALIDATION_ERROR` with `allowed: ['render','compost','bury']`; a non-registered herd returns `NOT_FOUND`.

## F2 - Medium - Husbandry dispose cannot select compost or an explicit renderer

- Evidence: `src/farmbench/tools/registry/animal-care.ts#animalCareToolEntries` reads `method`/`disposalMethod` (lines 658-663) but neither key is in the schema surface (same tables as F1), so the handler always defaults to `render` at 5,000 cents; the fresh-bedding compost branch (lines 695-723) is unreachable.
- Impact: the cheapest on-farm method and its bedding precondition are dead; agents pay 5,000 instead of 1,500.
- Fix: same schema declaration as F1; keep `COMPOST_COLD` as the negative gate.
- Positive regression: bedding then `husbandry_task task=dispose method=compost` charges 1,500 and records the duty.
- Negative regression: compost with no bedding within 30 days returns `COMPOST_COLD` and does not record the duty.

## F3 - Medium - Observation disposal slice names a tool that cannot dispose

- Evidence: `src/farmbench/engine/observe-views.ts` disposal slice sets `enablingTool: 'manage_livestock'`; `MANAGE_LIVESTOCK_ACTIONS` in `src/farmbench/tools/livestock/registry-livestock.ts` has no `dispose`, and the real dispose entries are `husbandry_task` and `manage_predation`.
- Impact: an agent following the hint reaches a tool that cannot clear the clock.
- Fix: emit `husbandry_task` with `task: 'dispose'`, or `manage_predation` when `herd.predation` is registered.
- Positive regression: after a death, every `sales.disposal[].enablingTool` names a registered tool whose action table contains a dispose action.
- Negative regression: `enablingToolCoverageReport` over the emitted hints reports zero unresolved.

## F4 - Medium - Compounding is one-shot per death and measures lateness from the newest carcass

- Evidence: `src/farmbench/engine/livestock-husbandry.ts#advanceDisposalCompounding` adds every settled key after the first charge (lines 1754-1763) and skips when all keys are settled (line 1701); `#staleDisposalClock` (line 1575) and `#disposalClock` use `Math.max(...remainingDeaths)`.
- Impact: a single carcass charges 2,250 once; the 1.5x growth and the 30,000 cap are effectively unreachable; older carcasses are treated as young as the newest death.
- Fix: carry a per-death late-day counter (or key the settlement by death + charge day) and compute lateness from the oldest outstanding death; keep the same-day idempotency stamp.
- Positive regression: one carcass left 5 days posts growing charges (2,250, 3,375, ...) capped at 30,000 and never double-posts on a Night re-run.
- Negative regression: a disposal recorded after the death stops further charges; a disposal recorded before the death does not.

## F5 - Medium - Two live Night inspection authorities disagree on dead stock

- Evidence: `src/farmbench/engine/waste-system.ts#advanceWasteNightTick` (called from `src/farmbench/engine/finance/lending-night.ts`) tests `disposes >= deaths.length` without ordering and includes `dead_stock`; `src/farmbench/engine/automation.ts#advanceWasteInspectionNight` (called from `src/farmbench/engine/scheduler/index.ts#runNightAutomations`) never includes `dead_stock` and posts a second `WASTE_INSPECTION` notice/liability for collection/spill misses.
- Impact: a pre-death disposal masks later dead stock; two notices and two charge mechanisms fire for the same night.
- Fix: make both passes consume `staleDisposalClock` for dead stock and emit one notice/charge authority (or give the automation pass a distinct notice code).
- Positive regression: dispose on day 1, death on day 2 -> dead stock is still overdue on day 3 in both passes.
- Negative regression: one night with one uncontained spill produces exactly one inspection notice and one inspection charge.

## F6 - Medium - No read-only inspection preview (prior DS-04 confirmed open)

- Evidence: `wasteInspectionOutcome` and `sampleWasteDutiesForInspection` are called only from `src/farmbench/engine/automation.ts#advanceWasteInspectionNight` and tests; `get_waste_status`/`get_spill_status` do not expose a sample or expected liability.
- Impact: the agent cannot see which duties will be sampled or the expected fine before the Night charge.
- Fix: add a read-only preview action to `get_waste_status` (or a `get_inspection_preview` tool) that calls the same helpers with the same seed scheme.
- Positive regression: the preview's sample and liability equal the Night outcome for the same seed/day and state.
- Negative regression: the preview mutates nothing (state hash unchanged).

## F7 - Medium - Predation disposal does not clear the deadstock sale gate

- Evidence: `src/farmbench/engine/predation.ts#chooseDisposalMethod` records the duty but never removes dead individual rows; `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate` blocks while `herd.individuals` has `status === 'dead'`; the husbandry path filters them (`src/farmbench/tools/registry/animal-care.ts` lines 755-769).
- Impact: after paying for disposal, every sale outlet still rejects the herd.
- Fix: share one `retireDeadIndividuals(herd)` helper between both disposal paths (or have the gate consult the disposal clock instead of raw individual status).
- Positive regression: after either dispose path, a sale of the herd returns past `DEADSTOCK_NOT_SALEABLE`.
- Negative regression: undisposed dead stock still blocks the sale.

## F8 - Low - Stale "realism-gated inside" comment with no gate

- Evidence: `src/farmbench/engine/finance/lifecycle-night.ts#disposalCompoundingNight` doc comment vs `src/farmbench/engine/livestock-husbandry.ts#advanceDisposalCompounding` (no ruleset read); `src/farmbench/engine/run-config.ts#resolveRunConfig` always resolves `realism_v1`. Prior DS-03 (hidden gate) is **not reproducible** in current source.
- Fix: update the comment to state that compounding runs unconditionally in the single realism ruleset.
- Positive regression: documentation check only; no behavioural test.
- Negative regression: n/a.

## Prior-finding status

| Prior id | Claim | Current status |
| --- | --- | --- |
| DS-01 | Both handlers write the shared `dispose` duty | Confirmed resolved: both call `recordCareTask`/`recordDisposalCareTask`. |
| DS-02 | Observation publishes a disposal slice | Slice exists; its `enablingTool` is wrong (F3). |
| DS-03 | Compounding gated to `realism_v1`/hidden seam | Not reproducible; no gate at the current owner (F8 comment drift only). |
| DS-04 | Inspection preview only in the Night automation pass | Confirmed open (F6). |
