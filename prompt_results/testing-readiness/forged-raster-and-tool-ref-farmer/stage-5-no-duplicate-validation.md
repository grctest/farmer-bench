# Stage 5 - No duplicate validation

Authority path: repeated registry installation and repeated reference checks.

Design intent: the check must fire once per reference and must not start
accepting a reference after a registry reload.

## Source verification

- `installRegisteredToolNames` (enabling-tool-integrity.ts:100-104) replaces the
  set wholesale; reinstalling the same registry is idempotent in value.
- `validateToolReference` (enabling-tool-integrity.ts:58-85) is pure over
  `(reference, toolSource)`: no memo, no mutation, so a repeat check returns the
  same verdict and cannot "fire twice" with an effect.
- `parseToolReference` (enabling-tool-integrity.ts:32-43) is deterministic; the
  embedded action is not stored in any cache.
- The only cache-like state is the module-level `installedToolNames`
  (enabling-tool-integrity.ts:93), overwritten - not merged - on each install,
  so a reload with the same registry cannot widen the accepted set.

## State effect (source-derived)

After a reload an unknown reference is still `UNKNOWN_TOOL`; no reference is
promoted to accepted. Nothing is posted or mutated by validation.

## Note (Low)

The installed set is process-global. Two registries in one process (tests,
dashboard plus CLI) share the last installed set; callers that need isolation
should pass an explicit `toolSource` to `validateToolReference` (already
supported) rather than rely on the module default.

## Verdict

Effective. Runtime not re-probed.
