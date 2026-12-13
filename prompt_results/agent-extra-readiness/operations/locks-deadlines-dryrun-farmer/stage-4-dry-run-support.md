# Stage 4 - Dry-run support

## Admission

`src/farmbench/tools/registry.ts#toolAcceptsDryRun` (`registry.ts:233`) returns true when the tool exists and its domain is in `DRY_RUN_DOMAINS` (`registry.ts:218-230`: machinery, labor, markets, finance, leases, field_work, livestock, apiary, storage, operations, scheduler).

- `acceptsDryRun` is stamped on every registry entry by domain (`registry.ts:798`, `:814`, `:823`, `:832`).
- The generated validation schema adds `dry_run` only for those domains (`registry.ts:256`), and `schemaWithExtraArgs` mirrors the same allowlist (`tools/registry/schema-extras.ts:34-43`).
- Dispatcher validation rejects the flag elsewhere: `tool-validation.ts:292-301` returns `VALIDATION_ERROR` at path `/dry_run`. This matches `lat.md/tool-domains.md#Dry run`.

## What works

Admission is a single domain allowlist shared by the wrapper, provider schema and dispatcher validation; the read-only `observe` domain is excluded, so `get_field_status`/`get_crop_guide` cannot silently accept a no-op preview flag.

## What is missing

- The documented `rest_until_fit` exception (lat.md/tool-domains.md:23) has no implementation to attach to - finding F2.
- `advance_one_day` is in the `labor` domain and therefore advertised as dry-runnable, but its preview is handled by a dispatcher special case, not the wrapper (see [stage 6](stage-6-dry-run-invoke.md)) - finding F1.
