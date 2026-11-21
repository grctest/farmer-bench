# Argument / schema fuzz farmer — analysis-only audit

## Scope

This folder documents a **deep, analysis-only** reproduction of `testing_prompts/15-argument-schema-fuzz-farmer.md` (method §1–§5 → deliverables §6). The objective was to adopt a fuzzing client's perspective and enumerate the tool registry, calling every tool with no args, `action`-only args, snake_case/camelCase aliases, wrong types, out-of-range numbers, unknown enums, oversized strings/arrays, copied argument keys, and blank required alternatives — then compare the provider-visible schema (`exportToolSchemas`) with what dispatch actually accepts.

**No source code, rules, golden files, fixtures, agent-readiness docs, or `lat.md` were modified.** Every proposed fix in `findings-and-fixes.md` is prose only. Home life / post-death succession is out of scope. No live model provider was invoked; all probes are deterministic and provider-free.

## Seed and runtime

- Fixed seed for every probe: `seed: '1'` via `createRun({ seed: '1' })`, then `createSession` → `invokeTool` / `invokeToolCore`.
- Dispatcher entry points exercised: `createSession`, `invokeTool`, `invokeToolCore`, `isFailedEnvelope`, `isSuccessfulEnvelope`, `end_phase` (phase advance for phase-gating probes).
- Runtime: `bun 1.3.14` (`/workspace/.tools/bun1314/bin/bun`). Probe scripts live under `/tmp/opencode/argument-schema-fuzz-farmer/` and are listed below.
- Probe window: **2026-11-21**, against the current working tree. No transient parse errors occurred; all probe scripts exited 0 with empty stderr. One probe used a probe-only state injection (`livestock: []`) to reach a state-gated branch — explicitly labelled where cited.
- `lat check` was attempted via the MCP wrapper and the CLI: the wrapper returned only `Check failed` with no diagnostics and no `lat` CLI is installed on PATH, consistent with `agent-readiness/implementation-status.md:190`. No graph validation could be run; this audit does not edit `lat.md`.

## Method

1. Read every non-test `lat.md/*.md` doc (excluding `lat.md/tests/**` and `lat.md/.cache/**`) plus root `README.md`; special focus on `tool-domains.md`, `tools.md`, `error-model.md`, `public-api.md`, `runner-internals.md`, `tool-catalog.md` and `agent-readiness.md`. Did not read `plans/` or `deferred/`.
2. Cross-relevance: read `agent-readiness-v2/README.md` and grepped the 26 v2 scenario folders for schema fallbacks, aliases, `NOT_FOUND`/`enablingTool`, error codes/status, envelopes and harness errors; read `agent-readiness/findings-and-fixes.md` and `implementation-status.md`. Also consulted the sibling `testing-readiness/adversarial-exploit-farmer/schema-and-aliases.md` (which overlaps the schema lens) to avoid duplicating its conclusions and to re-verify its numbers against the current tree.
3. Code-traced every symbol named in prompt §4 (fallbacks, `tool-validation`, `registry-types`, `registry`, `tool-codes`, `dispatcher`, registry/livestock directories, `api-manifest.json`, `public/ops-runner.ts`, `core/errors.ts`) and verified each claim in §3.
4. Enumerated the registry programmatically and compared `exportToolSchemas()` (`inputSchema`) with dispatch validation (`validationInputSchema`).
5. Ran seed-1 fuzz probes, capturing real codes, statuses, envelope narrowing, `issues`, `enablingTool`/`redirect`, and harness-fault counts. Every number in these documents comes from a probe; no output was fabricated.

## Registry enumeration (seed 1, current tree)

| Measure | Value |
|---|---|
| Registered tools (`TOOL_REGISTRY`) | **387** |
| Provider-visible tools / exported schemas | **387 / 387** |
| Placeholder tools (`PLACEHOLDER_TOOL_NAMES`) | **0** |
| Tools with hand-written `inputSchema` | **10** |
| Tools with generated fallback schema (`inputSchemaGenerated`) | **377** |
| Generated tools with a **closed** dispatch `validationInputSchema` (required alternatives) | **13** |
| Generated tools with a **permissive** dispatch `validationInputSchema` | **364** |
| Provider schemas that are closed (`additionalProperties:false`) | **387 / 387** |
| Distinct argument keys in `ALL_TOOL_ARG_KEYS` | **1,700** |
| Keys in `COMMON_TOOL_ARG_KEYS` merged into every generated schema | **117** |
| Tools with **no** per-tool entry in `TOOL_ARG_KEYS_BY_NAME` | **48** |
| Tools whose per-tool entry is exactly `['action']` | **10** |
| Generated provider-schema property count | **min 116, max 269, avg 128.7** |
| Distinct aliases in `TOOL_ARG_ALIASES` | **20** |
| Registered tool result codes | **321** (83 → `rejected`, 235 → `error`, 1 each → `ok`/`queued`/`partial`) |

Largest domains: `field_work` 58, `observe` 55, `finance` 35, `livestock` 34, `markets` 31, `operations` 29, `labor` 27, `machinery` 16, `leases` 13, `scheduler` 10.

## Verdict table per tool domain

Legend: **guarded** = malformed input rejected or normalized predictably with a stable envelope; **partially guarded** = core protection holds but a residual gap, opacity, or provider/dispatch mismatch remains; **unguarded** = malformed input is silently accepted or error identity is unreliable.

| Lens / domain | Representative evidence | Verdict |
|---|---|---|
| Schema coverage | 387/387 closed provider schemas; no tool reduces to `['action']`, but 48 tools have no per-tool entry and 10 only `action`; 116-key generic floor; concrete handler keys missing (`yieldScore`, `blockId`, `mix_tmr` components) | **partially guarded** |
| Alias normalization | 20 ID aliases mirrored; snake/camel + copied keys accepted; but normalization runs **after** validation and non-ID advertised keys (`binId`/`bin_id`) are silently ignored by `store_grain` | **partially guarded** |
| Error stability | `classifyToolError` + `requireToolResultCode` hold; `canonicalToolCode` **never called**; 235 registered codes map to `status:'error'` incl. used rejection codes (`INVALID_SALE`, `STAND_PLAN_REQUIRED`) | **partially guarded** |
| Boundaries | `MAX_ARGS_BYTES` 64 KiB, `hasValidArgShape`, Ajv bounds on hand-written + required-alternative tools; 364 generated tools accept unknown keys and untyped values; no crash / half-applied mutation observed | **partially guarded** |
| Envelopes | `ToolEnvelope` discriminates on `ok`; failure data carries `issues`/`reason`/`enablingTool`; both narrowing guards work; failure data type is intersected with `TData` | **guarded** (with type caveat) |
| Phase / availability | `isToolAvailableInPhase` + dispatcher availability filter and night gate; `sell_spot` morning `PHASE_NOT_ALLOWED`, evening reaches handler; `enablingTool` for livestock/labor phases | **guarded** |
| Discoverability | `enablingTool` on prerequisite/labor/controlled-work-order rejections and `redirect` for crop `sell_product`; but 116–269-key provider schemas and bare `UNKNOWN_*`/`error` codes obscure the actionable path | **partially guarded** |

## Summary

- The dispatcher's structural guards are strong: shape checks, a 64 KiB payload cap, closed provider schemas, required-argument alternatives on 13 high-value mutations, canonical result-code registration, phase/availability gating, idempotency and 3-strike locking all fired as designed. No handler crash, harness fault, or half-applied mutation was observed in any fuzz probe.
- The principal weaknesses are contract mismatches rather than crashes: (1) dispatch validation is permissive for 364/377 generated tools while the provider schema is closed, so unknown keys and wrong types are accepted at the boundary; (2) `canonicalToolCode` is dead code so legacy codes never reach the canonical vocabulary; (3) a large block of genuine rejection codes map to `status:'error'`; (4) per-tool schema entries lag handler surfaces on at least four concrete tools; (5) provider schemas are bloated to 116–269 properties, hurting discoverability.
- Two issues already recorded in `agent-readiness-v2` were re-checked and are **stale/fixed in the current tree**: the `manage_sprayer clean` snapshot crash (`registry/identity-preserved-contract-grain-farmer/stage-4-production.md`) and CE-7/RF-11 `toolStatusForCode` six-code gap (`certified-organic.../findings-and-fixes.md`, `risk-first-insurance.../findings-and-fixes.md`). The sibling `testing-readiness/adversarial-exploit-farmer/schema-and-aliases.md` independently records the permissive-schema and silent-default findings; this audit extends it with the full seven-lens domain breakdown and fresh counts.

## Probe commands (all provider-free)

```sh
BUN=/workspace/.tools/bun1314/bin/bun
$BUN /tmp/opencode/argument-schema-fuzz-farmer/enumerate.ts          # registry / schema / code inventory
$BUN /tmp/opencode/argument-schema-fuzz-farmer/enumerate2.ts         # domain counts, prop counts, action-only/no-entry lists
$BUN /tmp/opencode/argument-schema-fuzz-farmer/fuzz.ts               # 50+ fuzz probes via invokeTool / invokeToolCore
$BUN /tmp/opencode/argument-schema-fuzz-farmer/fuzz2.ts              # prerequisite, weak typing, sprayer, enabling hints
$BUN /tmp/opencode/argument-schema-fuzz-farmer/fuzz3.ts              # no-herd state, typed-key mismatch, NOT_FOUND shapes
$BUN /tmp/opencode/argument-schema-fuzz-farmer/schema-gaps.ts        # provider-schema vs handler-key spot checks
$BUN /tmp/opencode/argument-schema-fuzz-farmer/alias-check.ts        # alias coverage in ALL/COMMON key sets
$BUN /tmp/opencode/argument-schema-fuzz-farmer/status-audit.ts       # code → status distribution over 321 codes
$BUN /tmp/opencode/argument-schema-fuzz-farmer/structure-check.ts
$BUN /tmp/opencode/argument-schema-fuzz-farmer/bin-alias.ts
$BUN /tmp/opencode/argument-schema-fuzz-farmer/state-check.ts
```

Raw outputs are captured beside the scripts (`fuzz-output.json`, `fuzz2-output.json`, `fuzz3-output.json`, `enumerate2-output.txt`).

## Domain documents

- `schema-coverage.md`
- `alias-normalization.md`
- `error-stability.md`
- `boundaries.md`
- `envelopes.md`
- `phase-availability.md`
- `discoverability.md`
- `findings-and-fixes.md` — severity-ranked findings with prose-only proposed fixes
