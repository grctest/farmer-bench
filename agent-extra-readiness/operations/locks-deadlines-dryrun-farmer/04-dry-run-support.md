# Stage 4 — Dry-run support

## Question

Does `toolAcceptsDryRun` gate which tools can be previewed?

## Intended contract (docs)

`lat.md/tool-domains.md#Dry run` (line 17): `DRY_RUN_DOMAINS` "limits wrapping to machinery, labor, markets, and finance, injecting the `dry_run` flag into their schemas. Hand-written closed schemas in those domains declare the flag too, so dispatch validation agrees with the provider-facing schema." `registry-types.ts:57-63` says `acceptsDryRun` is "Set by the registry from the dry-run domain allowlist; the validation boundary rejects `dry_run` when this is absent." `lat.md/agent-readiness.md#Post-v2 remediation pass` (line 25) lists "`dry_run` gating" as closed.

## What works

- The gate itself is live. `src/farmbench/runner/dispatcher.ts#invokeToolCore:967-984` rejects `dry_run:true` for any tool where `toolAcceptsDryRun(name)` is false; the probe got `ok:false, code:'VALIDATION_ERROR'` with `issues[0].path === '/dry_run'` for `get_observation`.
- `toolAcceptsDryRun` (`registry.ts:205-208`) is a single lookup against `DRY_RUN_DOMAINS`, and the registry sets `acceptsDryRun` on every wrapped tool at `registry.ts:370,383,388`. Generated/fallback schemas get the flag via `validationSchemaFor:226`, `fallbackInputSchema:244`, and `toolArgSchema` (`input-schema-fallbacks.ts:577`).
- The gate is exercised in normal play: `plant_field` (field_work domain) accepts a preview, while `end_phase`, `end_day`, and `reflect` (clock domain) correctly refuse `dry_run` with `VALIDATION_ERROR` (probe).

## What is broken or missing for an AI agent

- **The documented four-domain list is stale.** `DRY_RUN_DOMAINS` (`registry.ts:191-202`) contains ten domains: machinery, labor, markets, finance, **leases, field_work, livestock, apiary, operations, scheduler**. The probe found `acceptsDryRun: 281` of `totalTools: 427`. `lat.md/tool-domains.md#Dry run` names only four.
- **Schema parity is false for 18 tools, 6 of them hand-written closed schemas.** Audit: `missingDryRunInSchema: 18`; `missingHandWrittenClosed` = `pause_work_order`, `cancel_work_order`, `reorder_work_order` (scheduler), `settle_crop_share` (leases), `refuel_generator`, `lay_up_machine` (machinery). For these, `toolAcceptsDryRun === true` and the tool is advertised in the phase, but a `dry_run:true` call is rejected by `validateToolArgs` before the handler: the probe got `code:'VALIDATION_ERROR'`, `must NOT have additional properties`. The direct contradiction of the doc is finding F2.
- The provider-facing schema is projected from the same `inputSchema` (`registry.ts:591-598`), so a native tool caller cannot even emit `dry_run` for those six tools — the preview is unreachable, not merely rejected.

## Fix

1. At registry assembly (`src/farmbench/tools/registry.ts:377-390`), merge `{ dry_run: { type: 'boolean' } }` into **every** `inputSchema` of a tool in `DRY_RUN_DOMAINS`, including hand-written closed schemas, or add the flag to those six schema declarations directly.
2. Add a module-load parity assertion beside the duplicate-name check (`registry.ts:415`): `toolAcceptsDryRun(name) === (inputSchema?.properties?.dry_run !== undefined)` for all 427 tools.
3. Update `lat.md/tool-domains.md#Dry run` to list all ten domains and state that the flag is injected at assembly; regenerate `src/farmbench/api-manifest.json` if the projected schemas change.

## Evidence citations

`src/farmbench/tools/registry.ts#DRY_RUN_DOMAINS:191-202`, `#toolAcceptsDryRun:205-208`, `:364-390`, `:591-598`; `src/farmbench/tools/input-schema-fallbacks.ts#toolArgSchema:577`; `src/farmbench/runner/dispatcher.ts:967-984`; probes `probe-dryrun.final.out` (`schemaAudit`, `unsupportedDryRun`, `schemaMismatchProbe`), `probe-orientation.final.out` (`acceptsDryRunCount`).
