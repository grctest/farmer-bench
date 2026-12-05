# 84 — Verification

## Method (hard-constraint compliant)

- Tools: read/glob/grep + `lat_locate` only. No bash/shell, tests, lint,
  typecheck, `lat check`, scripts, or providers run.
- Writes only under
  `prompt_results/agent-readiness-v6/label-compliant-applicator-farmer/`.
- Runtime **not re-probed**: no dispatcher-success claims; "Functional"
  stage verdicts are source-level trace closure only. Labels:
  **source-verified** (read at current owner), **source-derived**
  (arithmetic), **committed-artifact** (README).
- Seed/ruleset/horizon: no probe seed; single-ruleset mode (`README.md`);
  365-day source arithmetic only.

## Docs read

- Prompt 84 (full); `README.md`; `CHANGELOG.md`.
- `lat.md/` root inventory via glob; deep-read `lat.md/compliance-trade.md`
  (Application label checks, Documents and label constraints, Compliance
  filings, Sprayer hygiene) and `lat.md/machinery-labor.md` (relevant
  scheduler-adjacent sections). `lat_locate` returned no matches ⇒ direct
  reads (prompt allowance). `agent-readiness.md` / `remediation-state.md` /
  `code-quality-improvements.md` / `navigation.md` absent from root glob
  (**source-verified**), treated as unavailable.
- Prompt leads re-checked: L-01 mechanism present
  (`strictLabelPolicy`, `work-order-label-checks.ts:337-348`) but default
  `true` + no `labelPolicy` writer in `src/` (grep: 4 reads, 0 writes) ⇒
  F2, not "resolved". L-02 confirmed at creation
  (`work-order-planning.ts:503-526`) and activation
  (`registry-work-order-activation.ts:726-739`) ⇒ F1.
  `applicationConditionsFromGeometry` (`application-constraints.ts:87`) and
  `carryoverPlantBackMet` (`:440`) exist (grep); the live gate paths traced
  here use `checkZoneSprayBlocks`/`sprayLegalContextWithBuffer` —
  those two helpers' callers were not separately traced (recorded limit).

## Symbol existence / caller checks (grep-verified)

- `CROP_PROTECTION_LABELS:696`, `checkApplicationLabel:521`,
  `applicationViolationReasons:1487`, `LABEL_VIOLATION_CODE:19`,
  `protectionProductLabel:804`, `CROP_STAGE_LADDER:794`,
  `bufferMet:335`, `reiUntilTickFromHours:1390`, `reiEntryBlocked:1378`,
  `reiOverrideConsequence:1422`, `resistanceFactorAfterSpray:1805`
  (callers `agronomy.ts:678`, `pests.ts:1218`, spatial `:861`) —
  all `engine/application-constraints.ts` unless noted.
- `applySprayLabelChecks:91`, `checkZoneSprayBlocks:363`,
  `checkStandardSprayBlocks:514`, `BLOCKING_LABEL_REASONS:276`,
  `isBlockingLabelReason:305` — `tools/work-order-label-checks.ts`.
  `STRICT_BLOCKING_LABEL_REASONS:291`, `strictLabelPolicy:337`.
- `createSprayWorkOrder` — `tools/registry-work-orders.ts:1708`;
  `sprayLegalContextWithBuffer` — `tools/work-order-planning.ts:432`;
  `activateOperationWorkOrder` spray/REI legs —
  `tools/registry-work-order-activation.ts:720-858`.
- `fieldWorkToolEntries` (`spray_field` `:348`, `scout_field` `:643`) —
  `tools/registry/field-work.ts`; `sprayThresholdBlock:103`,
  `withRecordedSprayMode:36` — `tools/registry/field-work-resistance.ts`;
  `w3ReadToolEntries` incl. `get_crop_protection_label:222` —
  `tools/registry/w3-read-tools.ts`.
- `applySprayWorkOrder` — `engine/crop-operations.ts:1249`;
  `sprayCoverageEfficacy` — `engine/crop-interventions.ts:215`;
  `applySprayDriftComplaints` — `:322`;
  `driftComplaintRisk` — `engine/community.ts:734`;
  `recordNeighbourComplaint` — `engine/community.ts:616`;
  `driftDepositionFactor` — `engine/weather.ts:1585`;
  `recordViolation` — `engine/compliance.ts:833`.
- Common: `postLedgerEntry` `engine/ledger.ts:147`;
  `scoreFarmRun` `engine/scoring.ts:1033`;
  `assertStateInvariants` `engine/state/invariants.ts:118`;
  `buildObservation` `engine/observe.ts:2965`;
  registry/dispatcher symbols as in prompt 82 verification.
- Catalog: `crop_protection.json` five SKUs read in full; label table five
  SKUs read in full — parity exact.

## Arithmetic spot-checks (source-derived)

- Under-rate (F3): insecticide note 0.5 L/ac ÷ max 0.75 = 66.7% < 85% ⇒
  violation by construction (`work-order-label-checks.ts:207-213`).
- Taxonomy (F2): default strict adds 9 blocking reasons to the base 5;
  `legal.strict:false` cannot subtract (`:463-464` OR) and
  `labelPolicy:'standard'` has no writer ⇒ standard mode unreachable
  through public tools today.
- L-02 (F1): derived harvest inside PHI (e.g. harvestDay = day+2,
  phiDays 30) blocks; caller `harvestDay:364` replaces it
  (`work-order-planning.ts:504-508`) ⇒ `harvestAllowed` passes. No runtime
  claim — pure source read of the ternary.
