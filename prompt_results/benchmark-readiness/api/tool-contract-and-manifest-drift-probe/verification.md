# Verification — tool-contract and manifest-drift probe

All commands run in `/workspace/farmer-bench`. Targeted checks only; no full suite, golden, reference-year or broad generators were run.

## Public API manifest (F1, F6)

| Command | Exit | Observed |
| --- | --- | --- |
| `bun run api:check` (before fix) | 1 | `public API manifest is out of date`, 11 added exports |
| `bun run api:manifest` | 0 | `wrote src/farmbench/api-manifest.json with 1122 exports` |
| `bun run api:check` (after fix) | 0 | `public API manifest matches 1122 exports` |
| Simulated drift: removed first export + set `fingerprint: "deadbeef"`, then `bun run api:check` | 1 | `added exports: ADVANCED_SYSTEMS_EXPLOIT_CHECK_IDS`; `fingerprint differs: deadbeef (committed) vs ... (generated)`; manifest restored afterwards |
| `bun run api:check` (restored) | 0 | `public API manifest matches 1122 exports` |

## Barrel gate (F5)

| Command | Exit | Observed |
| --- | --- | --- |
| `bun run api:barrels` | 0 | `API barrel consistency passed (1122 root, 717 engine, 205 ops exports).` |

## Tool schema / registry parity (F4)

| Command | Exit | Observed |
| --- | --- | --- |
| `bun run tools:parity` | 0 | `Tool schema/registry parity passed (539 registered, 547 provider schemas).` |
| `bun -e "import './src/farmbench/tools/registry.ts'; const root = await import('./src/farmbench/index.ts'); console.log(Object.keys(root).length)"` | 0 | `registry-first OK, exports: 1122` (before fix: `ReferenceError: Cannot access 'WOOL_LB_PER_SHEEP_SHEARING' before initialization` at `engine/animal-enterprises.ts:80`) |

## Docs reference parity (F2)

| Command | Exit | Observed |
| --- | --- | --- |
| `bun run scripts/docs_tools.ts --check` (before regeneration) | 1 | `tool reference docs are out of date; run docs:tools` with missing / out of date / stale shard lists |
| `bun run scripts/docs_tools.ts` | 0 | `Wrote 539 tool schemas across 213 domain files` |
| `bun run docs:tools:check` | 0 | `Tool reference docs match 539 schemas across 213 domain files` |

## Targeted tests

| Command | Exit | Observed |
| --- | --- | --- |
| `bun test tests/unit/tools/registry-contract-parity.test.ts` | 1 | 5 pass, 1 fail. New tests `schema surface and registry agree on names and resolution` and `importing the registry before the root barrel does not throw` pass; pre-existing/unrelated `dry_run is admitted exactly when the provider schema advertises it` fails at `get_action_capacity`. |
| `bun test tests/unit/tools/reference-drift.test.ts` | 1 | 2 pass (`committed tool manifest matches the live registry`, `committed per-domain tool files cover every registered tool once`), 1 fail: pre-existing/unrelated `provider schemas expose handler arguments beyond action` (`set_automation exposes ruleType`). |

## Lint / docs / types

| Command | Exit | Observed |
| --- | --- | --- |
| `bunx biome check <8 touched files>` | 0 | `Checked 8 files ... No fixes applied.` |
| `lat check` | 1 | 289 pre-existing errors in the shared tree (other test specs / long leading paragraphs); a filtered run (`lat check \| grep -E "api-barrels\|scripts-and-tooling"`) returned no findings for the two edited lat.md files. |
| `bun run types` | 124 | Terminated by `timeout 240` before completion (repo-wide `tsc --noEmit` too slow in this environment); not run to completion. |

## Final cross-report reconciliation (2026-12-31)

The combined fixes from all 15 benchmark-readiness reports were reconciled after all workers completed:

| Command | Exit | Observed |
| --- | --- | --- |
| `bun run api:check` | 0 | `public API manifest matches 1126 exports` |
| `bun run api:barrels` | 0 | `API barrel consistency passed (1126 root, 717 engine, 209 ops exports).` |
| `bun run tools:parity` | 0 | `Tool schema/registry parity passed (545 registered, 553 provider schemas).` |
| `bun run docs:tools` | 0 | `Wrote 545 tool schemas across 158 domain files` |
| `bun run docs:tools:check` | 0 | `Tool reference docs match 545 schemas across 158 domain files` |

## Third-pass audit re-verification

Re-run from `/workspace/farmer-bench` on the current tree after all benchmark-readiness
changes landed:

| Command | Exit | Observed |
| --- | --- | --- |
| `bun run api:check` | 0 | `public API manifest matches 1126 exports` |
| `bun run api:barrels` | 0 | `API barrel consistency passed (1126 root, 717 engine, 209 ops exports).` |
| `bun run tools:parity` | 0 | `Tool schema/registry parity passed (549 registered, 557 provider schemas).` |
| `bun run docs:tools` | 0 | `Wrote 549 tool schemas across 160 domain files` (refreshed a stale `observe.json` after a later schema description change) |
| `bun run docs:tools:check` | 0 | `Tool reference docs match 549 schemas across 160 domain files` |
| `bun test tests/unit/tools/registry-contract-parity.test.ts` | 0 | 6 pass / 0 fail |
| `bun test tests/unit/tools/reference-drift.test.ts` | 1 | 2 pass (`committed tool manifest`, `committed per-domain files`), 1 pre-existing failure `order_imagery exposes fieldId` (schema advertises snake_case `field_id`; verified identical at HEAD) |

