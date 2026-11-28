# Verification record — Potato harvester (2-row trailed)

Persona fixed for all evidence: seed `42`, ruleset `standard`, shipped default opening farm, horizon one 365-day crop year (1,460 ticks). No dispatcher probe was authorized or run; no seed-1 or reference-profitability figure is used as evidence.

**Evidence classes** — **source-verified**: read directly from current `src/`/`lat.md/` at re-audit time (2026-11-28). **source-derived**: deterministic arithmetic over current source literals (can prove impossibility, never runtime success). **committed-artifact**: dated repo artifact (README/CHANGELOG/lat.md), not proof of today's behaviour. **runtime-probed**: executed by this auditor — **none in this audit**. **historical**: stale prior-audit content, replaced here after re-verification.

Severity: Critical = core-loop blocker/state corruption/money mint; High = advertised capability dead or materially misleading; Medium = partial mechanic, hidden state or agent friction; Low = localized schema/document/helper drift.

## What was re-verified

1. Catalog identity: one `potato_harvester_2row` row with all prompt literals in `src/farmbench/catalog/data/equipment.json` — source-verified.
2. Operation membership in `EQUIPMENT_OPERATIONS` and provider-visible machinery tool entries — source-verified.
3. Every symbol cited in the prompt was located in current `src/farmbench/**/*.ts` and its body read; absent symbols were recorded as gaps, not assumed.
4. Each stale COMMON and entity finding was re-checked; resolved claims were moved to `now-fixed`, residuals retained with corrected scope.
5. Ranked findings each carry an exact file/symbol fix and a positive and negative regression scenario.

## Evidence classification of the material claims

- source-verified: catalog literals, function bodies, guard codes, constants, registration/alias structure, ledger/NAV seams.
- source-derived: 3 ac/h × 365-day horizon arithmetic where relevant; no economic conclusion is drawn from it without a runtime run.
- committed-artifact: README/CHANGELOG/lat.md design statements consulted for intent only.
- runtime-probed: none. A fixed-seed public-dispatcher probe was not authorized for this re-run.

## Limits

- No `bun test`, full check chain, or live model provider was run.
- Second-season persistence and true 365-day terminal-state reachability remain unverified.
- Economic viability is reported separately from technical support and is not established here.

## Integrity

- Only the 16 files in this folder were written; source, tests, config, `lat.md/`, prompts, golden/reference artifacts and all other folders were left untouched.
