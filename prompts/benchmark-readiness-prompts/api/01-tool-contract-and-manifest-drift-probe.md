# Prompt: The tool-contract and manifest-drift probe

You are auditing FarmBench for agentic readiness under **one narrow systems lens: the public API manifest, the barrel export sets and the tool-envelope contracts are pinned, so an added, renamed or removed public symbol or tool contract is caught before publication**. The purpose is to find out whether this narrower slice of the benchmark works end-to-end through the public-surface check surface — not whether the whole farming life works. Treat every documented guarantee as suspect until you have traced a live caller and an observable effect; a published helper with no caller, an advisory-only record, or a metric that cannot change a decision is a finding, not a passing result.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/public-api.md` — the API surface, tool envelopes, versioning, settings and logging.
- `lat.md/api-barrels.md` — root/engine/domain/operations barrel boundaries and export lists.
- `lat.md/tool-catalog.md#Provider schema surface` — what the published provider schema surface claims.
- `lat.md/tool-plumbing.md#Result codes` — the tool result codes an envelope can carry.
- `lat.md/testing.md#Architecture and size gates` — the static gates that police public surface drift.

From these documents first, understand how public exports, the API manifest, barrel sets and envelopes are supposed to be pinned, and what "a public-contract change is deliberate, not accidental" must guarantee.

## 2. Audit objective

Audit the public API and tool-contract surface read-only. Do not modify source, do not regenerate a manifest and do not recompute golden hashes. Run the read-only checks (`bun run api:check`, `bun run api:barrels`, and targeted import checks in-process) and compare the checked-in `src/farmbench/api-manifest.json`, `src/farmbench/index.ts`, `src/farmbench/ops-surface.ts`, docs/reference tool data and the provider tool registry. Exercise an envelope parse, a schema/registry parity check and a version-constant read. Confirm that drift between the manifest, barrels, tools and docs is detected rather than silently accepted. The audit is not about farm profitability; it is about whether public-surface pinning and tool-contract drift are live, observable and correct.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real gate/check effect, not a notice-only result):

1. **Manifest pin** — does `src/farmbench/api-manifest.json` record the sorted runtime export names and canonical fingerprint that `scripts/generate-api-manifest.ts` compares against?
2. **Check command** — does `bun run api:check` (the generator's `--check` branch) fail on a missing/extra/renamed export instead of trusting the file?
3. **Barrel sets** — do `src/farmbench/index.ts` and `src/farmbench/ops-surface.ts` expose only the documented `public/*` and `ops-*` facets, and does `scripts/check-api-barrels.ts` catch reciprocal drift (root vs engine-only vs operations)?
4. **Tool envelopes** — do `ToolEnvelope`, `isSuccessfulEnvelope`, `isFailedEnvelope` discriminate on `ok` and carry `status`, a `ToolResultCode`, `stateHash`, `navCents`, `roundsUsed`/`roundsLeft`, optional `phaseClosed` and budget advisories?
5. **Tool registry parity** — does the provider schema surface match the registered tools and their declared argument schemas (`bun run catalog`/registry parity checks, no dead or missing tool)?
6. **Docs reference parity** — does `docs/reference/tools.json` (and any generated docs) match the live registry/tool contracts, or is it allowed to drift?
7. **Version pins** — do `VERSION`, `ENGINE_VERSION` and `SCHEMA_VERSION` appear in provenance and gate checks (`engineBuildHash`, `SCHEMA_VERSION` migration gate)?
8. **Settings resolution** — does `loadSettings` validate environment input once, and do `resolveSeed`/`resolveRunSettings` stay deterministic and comparable?
9. **Logging/metadata** — are logging/settings fields described by the docs actually emitted or consumed (no phantom settings)?
10. **Evidence** — does a clean `api:check` plus a deliberately simulated local drift (without editing the repo) show the check catches it, or is the pin cosmetic?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether the checks actually exercise the published surface. Specifically verify:

- `scripts/generate-api-manifest.ts`, `scripts/check-api-barrels.ts`, `src/farmbench/api-manifest.json`
- `src/farmbench/index.ts`, `src/farmbench/ops-surface.ts`, `src/farmbench/public/*`
- `src/farmbench/runner/dispatcher.ts#ToolEnvelope`, `#isSuccessfulEnvelope`, `#isFailedEnvelope`, `#ToolFailureData`
- `src/farmbench/version.ts#VERSION`, `#ENGINE_VERSION`, `#SCHEMA_VERSION`
- `src/farmbench/settings.ts#loadSettings`, `#resolveSeed`, `#resolveRunSettings`
- `docs/reference/tools.json` and whichever script generates/validates it
- Confirm every tool referenced by the published schema surface exists in the registry and its handler schema is actually registered (no dead alias, no phantom tool).
- For every helper the docs name, find its live callers: a published function with no caller is a defect to record.

## 5. Scope guardrails

Keep scope focused on the public API export surface, manifest/barrel gates, tool envelopes and version pins. Do not audit farm mechanics beyond what a public tool contract exposes. Do not regenerate the manifest or edit golden/reference files to make a check pass; report the drift instead. Expected checks failing on drift are successful outcomes; a silent accept is a finding.

## 6. Deliverables

Create a new folder named `prompt_results/benchmark-readiness/api/tool-contract-and-manifest-drift-probe/` under `prompt_results/` (separate from the other result roots). Within it create markdown documents mapping each stage of the public-surface loop, citing the `lat.md` docs and source files, and detailing **what works, what is broken or missing, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes. Every finding must cite either a file/symbol pair with its live-caller chain or a read-only command/check showing the observed result.
