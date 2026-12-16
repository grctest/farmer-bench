# Verification - `verify_field`

- Seed `farmbench-audit-field-verification-inspector-01`, ruleset `standard`, opening `default home-place farm`, horizon 365 days.
- All `src/farmbench/...ts#symbol` citations in the prompt were resolved against the current tree (file exists; symbol exists, exported or private as noted).
- Anchors: verify_field is registered: `src/farmbench/tools/registry/scheduler.ts:615`, dispatch `:843-848` | Outcome vocabulary: `PASS`/`ISSUE_FOUND` with `reworkHours` and canonical `missing_record:` reasons (`src/farmbench/engine/verification.ts`; `lat.md/scheduler.md`) | Pricing helpers: `missingRecordFindings` and `priceMissingRecord` (`src/farmbench/tools/registry/scheduler-verification.ts`; `lat.md/scheduler.md`)
- Runtime not re-probed.
- Not run: `bun test`, the full check chain, a live model provider, or a fixed-seed dispatcher probe. Runtime behavior is marked not re-probed.
