# Findings and fixes - loaders and attachments

## Resolved since prior audit

None (no prior equipment audit).

## Open findings

### F-09-01 - Medium - Catalog `suitableConstructTasks` is not the suitability authority

- File/symbol: `src/farmbench/catalog/equipment.ts` (schema field
  `suitableConstructTasks`) versus `src/farmbench/engine/application-constraints.ts#ATTACHMENT_CONSTRUCT_SUITABILITY`
  read by `#constructAttachmentGate`.
- Caller chain: `configure_machine`/`machineCapabilityVerdict` ->
  `constructAttachmentGate(attachmentId, subTask, ...)`.
- Before/after: editing `equipment.json` to make forks suitable for `grade`
  changes nothing; the hardcoded table still refuses. The catalog field is
  parsed and validated but never read.
- Fix: derive the suitability table from the catalog at load (pass the catalog
  row into the gate), or delete the catalog field and document the engine table.
- Regressions:
  - Negative: forks on `grade` -> `WRONG_ATTACHMENT`.
  - Positive: blade on `grade` -> allowed; a catalog edit to the bucket's tasks
    changes the verdict only after the fix.

### F-09-02 - Low - Overload wear uplift is unreachable on an allowed order

- File/symbol: `application-constraints.ts#loaderOverloadWearUpliftPct` versus
  `#constructAttachmentGate` (`actualLoadT > ratedLoadT` refuses).
- Before/after: on any allowed order `actual <= rated`, so the uplift is 0; the
  only way to see it is a caller passing inconsistent values to the pure helper.
- Fix: either allow overload with the uplift (priced misuse) or remove the
  helper from the consequence claims.
- Regressions: Negative: overload -> refusal (current). Positive (if changed):
  overload -> +wear priced once.

### F-09-03 - Low - Loader and attachments are non-opening

- File/symbol: `equipment.json` (skid_loader + three attachments) vs
  `starting_fleet`.
- Before/after: no construct chain before 3,000,000c plus an attachment.
- Fix: none required; disclose.
- Regressions: Positive: after purchase, construct is available.
