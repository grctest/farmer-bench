# Stage 4 — Dry-run support (`toolAcceptsDryRun`)

**Question:** does `toolAcceptsDryRun` gate which tools can be previewed?

**Answer: yes, a gate exists and is enforced at two seams, but it is domain-coarse rather than
per-tool, and two documented claims are stale.**

## Live gating chain (source-verified)

- `src/farmbench/tools/registry.ts#toolAcceptsDryRun` (`:251–254`) returns
  `findTool(name) !== undefined && DRY_RUN_DOMAINS.has(tool.domain)`. `DRY_RUN_DOMAINS` (`:235–247`)
  is the eleven domains: machinery, labor, markets, finance, leases, field_work, livestock,
  apiary, storage, operations, scheduler. The read-only `observe` domain is excluded.
- `TOOL_REGISTRY` wraps only tools whose domain is in `DRY_RUN_DOMAINS`
  (`registry.ts:848–855` via `withDryRunEntries`) and stamps `acceptsDryRun` from the domain
  (`:855`, `:871`, `:880`, `:889`); the flag is injected into generated provider schemas
  (`:274`, `:460–461`, `:1188–1196`).
- Dispatcher guard `dispatcher.ts:1208–1225` rejects `dry_run` on unsupported tools with
  `VALIDATION_ERROR` at `/dry_run`; `runner/tool-validation.ts#validateToolArgs` (`:259–273`)
  repeats it. `validationSchemaFor` (`:259–279`) adds `dry_run` boolean only for dry-run domains.
- `lat.md/tool-domains.md#Dry run` (`:17–23`) documents exactly this domain set and the two gates.

## Gaps

- **F4 [Low]** `acceptsDryRun` is documented as per-tool safety (`src/farmbench/tools/registry-types.ts:81`),
  but admission, wrapping and schema injection are all driven by the domain set. Every tool in
  an enabled domain is previewable regardless of its own side-effect profile; a tool cannot opt
  in via `tool.acceptsDryRun === true` alone because `TOOL_REGISTRY` only wraps domain members.
  Fix: set `acceptsDryRun` per tool and drive `toolAcceptsDryRun`/wrapping from it.
- **F7 [Low] stale doc claim — phantom `rest_until_fit`.** `lat.md/tool-domains.md:23` says
  "`rest_until_fit` refuses the flag explicitly", and `lat.md/tool-catalog.md:90` lists it at
  order 47.1 as dispatcher-owned. No `rest_until_fit` exists anywhere in `src/**` (repo-wide
  grep); current labor tools are `rest_worker` (order 47.05, `labor.ts:814–863`) and
  `advance_one_day` (47.15, `:864–879`). `CHANGELOG.md:183` still claims it was added. This is a
  documented recovery tool an agent/operator cannot discover. Historical lead:
  `core_plans/_work/digests/C28-operations-clock.md:160` records it as "documented but
  unregistered"; a separate prior audit (`prompt_results/agent-readiness-v6/solo-diy-farmer/findings-and-fixes.md`,
  F-14) independently found the same. Fix: register the tool or correct both lat.md pages and
  the changelog.
- **F7 (cont.) stale doc claim — Night dry runs.** `lat.md/simulation.md:13` and
  `runner-internals.md` say dry-run previews remain callable at Night, but the night gate
  `dispatcher.ts:1242–1262` has no dry-run exception: `rejectionRead = isReadOnlyTool(tool)`
  (`:1194`), so a preview of a mutation tool at Night returns `PHASE_NOT_ALLOWED`. Fix: add a
  `dry_run` exception to the gate or correct the docs.

**Evidence:** source-verified (`registry.ts:235–254,848–855,274,1188–1196`,
`tool-validation.ts:259–273`, `dispatcher.ts:1208–1225,1242–1262,1194`,
`labor.ts:814–879`); committed-artifact/docs. No runtime probe run.
