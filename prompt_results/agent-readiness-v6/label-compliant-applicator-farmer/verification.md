# Verification - method and limits

- Read every non-test Markdown file directly under `lat.md/` (58 files) plus root `README.md` and `CHANGELOG.md`; did not read `lat.md/tests/**`, `lat.md/.cache/**`, `plans/` or `deferred/`.
- Traced `spray_field`, `scout_field`, `get_crop_protection_label`, `get_drift_risk`, `get_field_status` and `get_observation` through registry entries and handlers.
- Followed `CROP_PROTECTION_LABELS`/`protectionProductLabel`/`CROP_STAGE_LADDER`/`stageAllowed`/`checkApplicationLabel`/`applicationViolationReasons`/`DRIFT_MIN_WIND_MPH`/`bufferMet`/`reiUntilTickFromHours`/`reiEntryBlocked`/`reiOverrideConsequence`/`reiEntryOutcome`, `REI_OVERRIDE_MODES` (`foundation-seams.ts`), `work-order-label-checks.ts#applySprayLabelChecks`/`checkZoneSprayBlocks`/`checkStandardSprayBlocks`/`BLOCKING_LABEL_REASONS`/`STRICT_BLOCKING_LABEL_REASONS`/`isBlockingLabelReason`/`strictLabelPolicy`, `createSprayWorkOrder`, `sprayLegalContextWithBuffer`, `activateOperationWorkOrder`, `applySprayWorkOrder`, `sprayCoverageEfficacy`, `applySprayDriftComplaints`, `resistanceFactorAfterSpray`, `driftComplaintRisk`, `recordNeighbourComplaint`, `driftDepositionFactor`, `recordViolation`, `postLedgerEntry`, `scoreFarmRun` and `assertStateInvariants`.
- Compared the product manifest's `crop_protection` ids with the label-table keys: exact match, no missing or extra.
- Re-derived LA-1/LA-2 from the schema key table, the legal-context builder and the strict policy default; re-checked prior L-01/L-02 at current source.
- No `bun test`, no full check chain, no `lat check`, no app run, no dispatcher probe, no live provider. Runtime behaviour is **not re-probed**.
- No fixed seed was set because no run was executed; ruleset `realism_v1`, canonical `standard` opening and 365-day horizon are recorded for a future probe.
- No EIO or mount error was encountered.
- Evidence classes: source-verified only; prior audit ids are historical leads re-checked in source.
