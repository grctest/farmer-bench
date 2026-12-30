# Findings and fixes

Re-derived 2026-12-29 from the current tree and fixed-seed (`--seed 1`)
dispatcher probes for `prompts/sales-prompts/26-traceability-chain-audit-farmer.md`.

Evidence classes: `source-verified` (file/symbol + live caller chain) and
`runtime-probed` (seed-1 `invokeTool` probes in `run/`).

## F1 — BLOCKER: farm-level `chainAuditReport.traceable` is unreachable

- **Where:** `src/farmbench/engine/chain-audit.ts#dutyEvidenceFor` (line 107),
  `#chainAuditTraceable` (line 98), `src/farmbench/engine/lifecycle-chains.ts#LIFECYCLE_CHAINS`,
  `src/farmbench/engine/community.ts#neighbourSaleBlock` (line 385),
  `src/farmbench/engine/verification.ts#verificationFieldsFor` (line 899).
- **Evidence:** `dutyEvidenceFor` only accepts a completed work order whose
  `operation` matches the duty id or one of the duty's tool names, plus
  `valueAddedProductionEvidence` for `value-added/cleanout`. Only 6 of the 31
  published duties can ever match (`plant`, `fertilize`, `spray`, `harvest`,
  `dry-store`, `value-added/cleanout`). Probe
  `run/probe-sale-and-residue.ts#AUDIT_CREDIT_REACHABILITY` records all 31
  duties via the public tool and gets `complete: 0, missing: 31, traceable: false`,
  `auditReady: false`, `cleanAuditCreditCents: 0`.
- **Impact:** the honey neighbour/co-op/donation gate and the 5,000c clean-audit
  credit are permanently closed. `traceability` in the report is decorative for
  every sale path except the lot-level `traceabilityComplete`.
- **Fix:** make each duty's evidence derivable from the state it describes, e.g.
  - `dairy-day/*`: read persisted milk lots and milking records;
  - `apiary-season/*`: read apiary colony/audit state;
  - `livestock-herd/*`: read herd records and completed husbandry work;
  - `value-added/label|traceability|withdrawal|sell|expired_disposal`: read
    `valueAdded.batches` and their output lot state;
  - `crop-season/soil-test|sell`: read the latest soil test order and a closed
    sale contract/ledger entry;
  or narrow `chainAuditTraceable` to the duties that are actually controllable
  and stop using it as a hard gate for honey sales.

## F2 — BLOCKER: real honey lots are never traceable and cannot be repaired

- **Where:** `src/farmbench/tools/livestock/registry-apiary-harvest.ts`
  (honey lot creation ~line 352–370), `src/farmbench/engine/food-safety.ts#traceabilityComplete`
  (line 463), `src/farmbench/tools/livestock/registry-livestock-sales.ts:850–862`,
  `src/farmbench/engine/community.ts:385`.
- **Evidence:** the harvested honey lot is written as
  `{id, productId: 'honey_extracted', quantity, unit, valueCents, grade}`
  with no `origin`, `harvestReport`, `seedLotId` or `processedFromLotId`.
  `honey_extracted` is in `RESIDUE_TESTED_PRODUCTS`, so `sellLivestockProduct`
  refuses every honey lot with `TRACEABILITY_INCOMPLETE` and suggests
  `manage_livestock action:inspect` (a read-only action). Probe
  `run/probe-sale-and-residue.ts#HONEY_LOT` confirms
  `traceableBefore:false → record_chain_audit stored missing → traceableAfter:false → saleCode:TRACEABILITY_INCOMPLETE, cashDelta:0`.
  `HONEY_NEIGHBOUR` returns `TRACEABILITY_INCOMPLETE, enablingTool: record_chain_audit`.
- **Impact:** honey is unsellable on every outlet; the traceability mechanic
  blocks rather than reduces risk.
- **Fix:** stamp a persisted lineage field on the honey lot at extraction
  (e.g. `origin: { apiaryId: colony.id, day, yearIndex }` or
  `processedFromLotId` from a recorded honey batch), include it in
  `traceabilityComplete`, and make the honey branch of `neighbourSaleBlock`
  read the lot lineage rather than the farm-level `chainAuditReport.traceable`.
  Give `TRACEABILITY_INCOMPLETE` a real remediation enabling tool if any lot
  can become untraceable.

## F3 — HIGH: `buildObservation` drops saleable lots and prunes the chain slice

- **Where:** `src/farmbench/engine/observe-views-slices.ts#SALES_SLICE_CHAR_BUDGET`
  (900), `#boundSalesSlices`, `#SALES_SLICE_PRUNE_ORDER`,
  `src/farmbench/engine/observe-views.ts:1596–1830, 2480–2502`.
- **Evidence:** probe `run/probe-chain-audit-loop.ts` with two saleable lots
  (one traced, one untraced) returns only one row in `sales.saleableLots`; the
  floor slice is trimmed to one item when the 900-char budget is exceeded.
  `sales.credentials.chain` is `undefined` after an audit row exists because
  `credentials` is last in the prune order.
- **Impact:** the agent cannot see all lot lineage or any audit status in the
  default observation.
- **Fix:** budget by removing bulky optional fields rather than dropping
  `saleableLots` rows; keep a compact `lineage: [{lotId, traceable}]` array in
  the floor set; include `credentials.chain` in the floor (as a compact
  summary) or publish it outside the budgeted sales slice.

## F4 — HIGH: observation chain summary contradicts the audit report

- **Where:** `src/farmbench/engine/observe-views.ts:2480–2502`.
- **Evidence:** the observation builds `chain` from
  `state.chainAudit.records` only. With one `plant` record, the unbudgeted
  observation reports `{"complete":1,"missing":1,"outstanding":["label"]}`
  after a second label record, while `chainAuditReport(state).summary` reports
  `{"complete":1,"missing":30,"waived":0,"total":31}` for the same state. With
  just the plant record it reports `complete:1, missing:0` against a report of
  30 missing duties.
- **Impact:** the agent is told there are no custody gaps when 30 duties are
  missing.
- **Fix:** build the observation `chain` from
  `chainAuditReport(state).summary` and include the first N missing duty ids.

## F5 — MEDIUM: `record_chain_audit` returns the caller's status, not the stored one

- **Where:** `src/farmbench/tools/registry/foundation.ts:1325–1342`.
- **Evidence:** probe `AUDIT_NO_EVIDENCE` returns `data.status: "complete"`
  while `data.record.status: "missing"`.
- **Impact:** an agent that reads the top-level status believes the audit row
  completed; downstream `traceable` stays false.
- **Fix:** return `status: recorded.chainAudit?.records?.at(-1)?.status` (the
  stored value), or move the caller's requested status into `requestedStatus`.

## F6 — MEDIUM: engine `recordChainAudit` call sites silently no-op or store missing

- **Where:** `src/farmbench/tools/livestock/registry-livestock-followups.ts`
  lines 129–139 (`livestock-herd/records`, `evidenceTool: 'manage_livestock'`),
  358/486/811/871/920/977 (`breed` uses `'give_colostrum'`),
  `src/farmbench/tools/livestock/registry-apiary-harvest.ts:376–382`
  (`apiary-season/harvest-sell`).
- **Evidence:** `recordChainAudit` returns the state unchanged when
  `evidenceTool` is not in `duty.toolNames`. `records` allows only
  `['get_document','file_report']`, `breed` only `['manage_livestock']`, and
  `give_colostrum` / `manage_livestock` are outside those sets. Probe
  `ENGINE_NOOP_EVIDENCE_TOOL` shows `sameState: true` (record count unchanged).
  The honey harvest call passes a valid tool name but is stored as `missing`
  because `dutyEvidenceFor` finds no matching completed work order.
- **Impact:** even the engine's own real work never writes an evidenced chain
  record; `chainAuditReport` cannot advance.
- **Fix:** align `evidenceTool` with `duty.toolNames` in the follow-up call sites
  (e.g. `file_report` for `records`, `manage_livestock` for `breed`), and add a
  state-evidence check for `apiary-season/harvest-sell` (honey lot present in
  inventory for the colony/year) in `dutyEvidenceFor`.

## F7 — MEDIUM: lineage never changes grain price and is not required for grain sales

- **Where:** `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`
  (line 645), `src/farmbench/tools/registry/markets-tool-sell-spot.ts:423–441`,
  `src/farmbench/engine/food-safety.ts#residueTestRequired` (line 47).
- **Evidence:** probe `SELL_SPOT` traced and untraced corn both settle at
  460c/bu with revenue 46,000c and cash delta 45,885c. `sell_spot` sets
  `requireTraceability: residueTestRequired(lot.productId)`, which is `false`
  for grain; `settledLotPriceCents` has no traceability factor.
- **Impact:** the prompt's sales lens ("lineage should reduce sale risk and
  rejection") has no transmission to grain price or rejection; the only real
  transmission is the residue-tested (animal/egg/honey) path.
- **Fix:** if traceability is intended to pay, add an explicit
  verified-lineage quality/premium term (or discount for untraceable lots) to
  `settledLotPriceCents` and persist the reason, or update `lat.md` and the
  prompt to scope the mechanic to residue-tested products only.

## F8 — LOW: `get_apiary_quality` advertises chain-of-custody data it does not return

- **Where:** `src/farmbench/tools/registry/foundation.ts:200–205` (tool
  description) versus `src/farmbench/engine/apiary-quality.ts` (`apiaryQuality`)
  and the handler at `foundation.ts:1257`.
- **Evidence:** the description says "chain-of-custody audit state", but
  `apiaryQuality` has no `chainAudit` field and does not call
  `chainAuditReport`.
- **Fix:** add a compact `chainAudit: chainAuditReport(state).summary` (plus
  honey-lot `traceable`) to the `get_apiary_quality` payload, or remove the
  claim from the description.

