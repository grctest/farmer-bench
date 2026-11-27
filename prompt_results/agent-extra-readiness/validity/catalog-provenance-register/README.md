# Catalog-provenance-register farmer — readiness audit index

Scope: one narrow systems lens — **can an unsourced or untagged constant reach a published run?** The audit checks whether the catalog source/provisional registers and the catalog-bundle hash are live, observable and correct through the public tool surface across a fixed `--seed 1` season. It does not audit broad farm profitability, nutrient trees, marketing, or livestock.

## Probe setup (honest reproduction notes)

All numbers below were produced by actually running the repository through its public tool surface with Bun 1.4.4 (the project declares Bun ≥ 1.3.14). The workspace mount intermittently returned `EIO`, so the runnable tree was mirrored to `/tmp/fbwork` with per-file retry; every cited source line was cross-read from the live workspace path. No result value was hand-authored: hashes, counts, gate/tool responses and run outcomes are direct stdout from `runCli(...)`, `loadCatalogBundle`/`buildCatalogBundle`, and `createRun` → `createSession` → `invokeTool`.

Probes actually executed:

| Probe | Surface | Observed |
|---|---|---|
| Catalog load | `runCli(['catalog','check'])` | `catalogHash: 22b2ffe4…`, 15 crops, 61 products, 5 market channels; **no coverage/tag fields** |
| Clock smoke | `runCli(['smoke','--seed','1'])` | `phasesAdvanced: 4`, `stateHash: e4f7b0d0…` |
| Fixed-seed no-op year | `runCli(['run','--seed','1'])` | `steps: 1460`, `navCents: 21175513`, `finalHash: 718082a3…` |
| Fixed-seed scripted year | `runCli(['run','--driver','scripted_farm_year','--seed','1'])` | `ticks: 1460`, `finalHash: d10cbf01…`, `profitCents: -7676494` (profit out of scope) |
| Register content probe | direct helper calls | 87 source rows, 87 provisional rows, 87 required ids, coverage 100%, all 87 rows `low`/only 15 with URL+retrieval date |
| Untagged price probe | `buildCatalogBundle` + `createRun({seed:'1',catalog})` + `createSession` + `invokeTool` | price `12 → 99999` and `provenance.source='UNREGISTERED-UNTAGGED-PRICE'` accepted; **no throw**, hash `22b2… → f83363cb…`; run and tool calls proceeded |
| Tool-surface probe | `TOOL_REGISTRY` + `invokeTool('get_observation')` + `invokeTool('get_source_register')` | no provenance/register tool (`UNKNOWN_TOOL`); no register field in observation |

## Stage documents

1. [Orientation](01-orientation.md) — what the docs promise about register tagging and what the agent can actually see.
2. [Bundle build](02-bundle-build.md) — `--seed 1` catalog bundle construction and canonical hash.
3. [Source register check](03-source-register-check.md) — `SOURCE_REGISTER` / `assertSourceRegister` live-caller trace.
4. [Provisional register check](04-provisional-register-check.md) — `PROVISIONAL_REGISTER` / `assertProvisionalCoverage` coverage trace.
5. [Hash binding](05-hash-binding.md) — whether `hashCatalogBundle` binds tagged constants to a run.
6. [Untagged probe](06-untagged-probe.md) — injecting an untagged price constant through the public surface.
7. [Publication attempt](07-publication-attempt.md) — trying to publish/inspect the untagged constant.
8. [Evidence and settlement](08-evidence-and-settlement.md) — what a fixed-seed 365-day year proves about register gating.

## Ranked findings

See [findings-and-fixes.md](findings-and-fixes.md). Top three:

1. **Critical** — Every register assertion and coverage helper has zero live callers; an untagged price constant reached a `--seed 1` run and a hashed bundle with no rejection.
2. **High** — `hashCatalogBundle` hashes catalog data but not the source/provisional registers or code-level constants, so the hash cannot bind "tagged constants used by the run" as documented.
3. **High** — No public tool or observation field exposes register required-sets or coverage, so an agent cannot see which constants need a tag before acting.

## Documentation grounding

Design intent read: all non-test `lat.md/*.md` files plus root `README.md`. Primary anchors: `lat.md/catalog-domains.md#Registers and realism data`, `lat.md/provenance-integrity.md#Canonical hashing`, `lat.md/catalog.md#Catalog bundle`, `lat.md/validity.md#Publication gates`, `lat.md/validity-evidence.md#Automated evidence assembly`, `lat.md/tools.md#Observations`, `lat.md/tool-domains.md#Schema fallbacks`, `lat.md/cli-commands.md#Catalog and smoke`, `lat.md/navigation.md#Data and configuration`.
