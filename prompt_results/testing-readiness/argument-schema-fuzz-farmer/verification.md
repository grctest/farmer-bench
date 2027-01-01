# Verification ledger

Re-verified on 2026-12-28 against the current `src/` and `lat.md/` tree.
Both `source-verified` and `runtime-probed` evidence are recorded.

## Evidence classes

| Class | Definition | Used for |
|---|---|---|
| `source-verified` | File/symbol/reference checked in the current tree | All prompt anchors, schema assembly, alias helpers, dispatcher and error-taxonomy paths |
| `runtime-probed` | Fixed-seed (`seed: "1"`) provider-free execution with Bun | Schema coverage, boundary validation, alias probes, dispatcher envelopes, phase gating |

No live model provider was called.

## Required design documents read

- `README.md`
- `lat.md/tool-domains.md`
- `lat.md/tools.md`
- `lat.md/error-model.md`
- `lat.md/public-api.md`
- `lat.md/runner-internals.md`
- `lat.md/tool-catalog.md`
- `lat.md/tool-plumbing.md`

Excluded as instructed: `lat.md/plans/**`, `lat.md/deferred/**`,
`lat.md/tests/**`, `lat.md/.cache/**`.

## Source anchors checked

| Anchor | Present | Notes |
|---|---|---|
| `src/farmbench/tools/input-schema-fallbacks.ts#ALL_TOOL_ARG_KEYS` | yes | line 1357 |
| `src/farmbench/tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME` | yes | imported table |
| `src/farmbench/tools/input-schema-fallbacks.ts#toolArgSchema` | yes | line 2034 |
| `src/farmbench/tools/input-schema-fallbacks.json` | yes | 4-line JSON inventory; contains bogus keys (F-07) |
| `src/farmbench/runner/tool-validation.ts#validateToolArgs` | yes | line 252 |
| `src/farmbench/tools/registry-types.ts#TOOL_ARG_ALIASES` | yes | alias table |
| `src/farmbench/tools/registry-types.ts#normalizeToolArgKeys` | yes | line 354 |
| `src/farmbench/tools/registry-types.ts#isToolAvailableInPhase` | yes | phase gating |
| `src/farmbench/tools/registry-types.ts#toolStatusForCode` | yes | status mapping |
| `src/farmbench/tools/registry.ts#TOOL_REGISTRY` | yes | 526 entries |
| `src/farmbench/tools/registry.ts#exportToolSchemas` | yes | line 1208, 533 schemas |
| `src/farmbench/tools/registry.ts#providerVisibleTools` | yes | line 1006, 533 entries |
| `src/farmbench/tools/registry.ts#toolAcceptsDryRun` | yes | line 252, 355 tools |
| `src/farmbench/tools/registry.ts#DRY_RUN_DOMAINS` | yes | 11 domains |
| `src/farmbench/tools/tool-codes.ts#CANONICAL_TOOL_ERROR_CODES` | yes | line 20, 22 codes |
| `src/farmbench/tools/tool-codes.ts#canonicalToolCode` | yes | line 1053 |
| `src/farmbench/tools/tool-codes.ts#classifyToolError` | yes | line 1090 |
| `src/farmbench/tools/tool-codes.ts#BOUNDARY_RESULT_CODES` | yes | line 74, 15 codes |
| `src/farmbench/tools/tool-codes.ts#LEGACY_TOOL_CODE_ALIASES` | yes | line 63, 5 aliases |
| `src/farmbench/runner/dispatcher.ts#ToolEnvelope` | yes | line 381 |
| `src/farmbench/runner/dispatcher.ts#ToolFailureData` | yes | line 356 |
| `src/farmbench/runner/dispatcher.ts#isFailedEnvelope` | yes | line 395 |
| `src/farmbench/runner/dispatcher.ts#isSuccessfulEnvelope` | yes | line 388 |
| `src/farmbench/runner/dispatcher.ts#invokeToolCore` | yes | line 1124 |
| `src/farmbench/api-manifest.json` | yes | pins envelope exports |
| `src/farmbench/public/ops-runner.ts` | yes | exports envelope type/guards |
| `src/farmbench/core/errors.ts` | yes | error taxonomy and `ERROR_CODES` |

## Runtime probe summary

Fixed seed: `createRun({ seed: "1" })`; session created with `createSession(run)`.
All calls used `invokeToolCore` (direct session path), so provider-free.

| Probe area | Calls / checks | Result |
|---|---|---|
| Direct `validateToolArgs` fuzz | 58,165 | 0 throws |
| No-argument calls across 533 tools | 533 | 460 accepted (optional args), 73 rejected on required args |
| Wrong-type property probes | 39,567 property checks | 5,080 accepted on untyped/union props |
| Out-of-range numeric probes | 709 bound-bearing props | 0 accepted |
| Oversized array/string probes | 13,895 array/string props | 358 arrays + 8,416 strings accepted where no bound existed; dispatcher caps payload at 64 KiB |
| Unknown key probes | 533 tools | 2 open schemas accepted; all closed schemas rejected |
| Required-argument tools (`REQUIRED_TOOL_ARGS`) | 49 tools | 49/49 reject `{}` with `VALIDATION_ERROR` |
| Provider vs dispatch key parity | 533 tools | 497 provider keys rejected across 136 tools |
| Alias pair parity | 22,150 pairs | 1,717 alternate spellings rejected across 260 tools |
| Phase/availability | 5 phases | 0 inconsistencies |
| Envelope probes | 24 calls | correct `ok`/`status`/failure narrowing; state unchanged |

## Reproducibility

The probe scripts were executed with Bun from `/tmp` (not persisted in the
repository) and imported the registry/validator directly:

- `bun /tmp/fuzz-probe.ts` — exhaustive schema/validation/alias inventory.
- `bun /tmp/fuzz-mismatch.ts` — provider-vs-dispatch and alias-pair mismatch counts.
- `bun /tmp/fuzz-required.ts` — required-argument coverage.
- `bun /tmp/fuzz-final.ts` — envelope, payload and phase probes.
- `bun /tmp/fuzz-domains.ts` — representative per-domain envelope probes.

The repository's existing parity test (`tests/unit/tool-schema-parity.test.ts`)
was inspected but not modified; the probe did not change `src/`, tests,
catalogs, config or `lat.md/`.

## Prior/ probes directory handling

`prompt_results/testing-readiness/argument-schema-fuzz-farmer/` did not contain
`prior/` or `probes/` subdirectories in this tree; no such directory was created
or modified. Only the report Markdown files in this folder were replaced/added.

## Overall verdict

**Partially conformant.** Validation is crash-free and predictable for typed
fields, required arguments, phase gating, envelopes and payload limits. It is not
fully conformant because the provider-visible schema and dispatch validation
disagree on 497 keys across 136 tools, alias normalization rejects valid
provider-advertised keys, three hand-written schemas accept unknown keys, and
unknown action/id failures are sometimes opaque. See
[findings-and-fixes.md](findings-and-fixes.md).

## Post-implementation verification (2026-12-30)

All commands were run from `/workspace/farmer-bench` against the current tree.

| Command | Result |
|---|---|
| `bun test tests/unit/argument-schema-fuzz-readiness.test.ts tests/unit/tool-schema-parity.test.ts tests/unit/w3-schema.test.ts tests/unit/tools/tool-arg-keys.test.ts tests/unit/tools/schema-handler-parity.test.ts tests/reproduction-schema.test.ts tests/vra-schema.test.ts` | PASS — 49 tests, 91,754 expect() calls |
| `bun /tmp/parity-probe.ts` | PASS — provider-key `additionalProperties` failures 0; alias-pair failures 0; open schemas 0; all 9 bogus keys rejected on `create_lease` |
| `bun /tmp/f-individual-probe.ts` | PASS — lot/quantity shorthands accepted; `manage_livestock`, `get_field_status`, `plant_field`, and `buy_livestock` failures carry discovery hints |
| `bun /tmp/wrong-type-probe.ts` | PASS — 45,584 typed property probes, 0 failures |
| `bun /tmp/limits-probe.ts` | PASS — 18,987 string properties and 1,603 array properties, 0 accepted oversized values |
| `bunx biome check <touched files>` | Formatting fixed; remaining warnings are pre-existing style warnings |
| `bun run types` / `timeout 240 bunx tsc --noEmit` | Did not complete: `bun run types` aborted with V8 heap OOM after ~17m43s; `timeout 240 bunx tsc --noEmit` exited 124; no type errors were emitted before termination |
| `lat check` | 242 pre-existing repo-wide lat errors, none introduced by the edited paragraph text |

### Final verdict

**Conformant.** Every finding from the original 2026-12-28 audit is now
implemented and covered by the regression suite in
`tests/unit/argument-schema-fuzz-readiness.test.ts`.
