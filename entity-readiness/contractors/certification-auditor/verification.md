# Verification — certification auditor

## What was executed

Only read operations: direct file reads of all non-test `lat.md/*.md` (excluding `lat.md/tests/**` and `lat.md/.cache/**`), root `README.md`, root `CHANGELOG.md`, and current `src/` files; targeted `grep`/`awk` caller searches. The deliverable directory was created and written. **No source, test, catalog, configuration or `lat.md/` file was modified. No sibling folder was touched.**

**Not executed:** `bun test`, `bun run check` (or any full check chain), live model providers, and any dispatcher probe (including the optional fixed-seed probe). No runtime success is claimed anywhere in this audit.

## Evidence classes

| Class | Used for |
|---|---|
| source-verified | All current findings, traces, gates, and arithmetic — derived by direct reads of current `src/` during this audit. |
| committed-artifact | Dated design/status docs (`lat.md/*`, `README.md`, `CHANGELOG.md`) and published reference figures; used for intent and provenance, never as proof of current runtime behavior. |
| runtime-probed | **None.** |
| historical | Prior `agent-readiness*/certified-organic-ecosystem-farmer` audits, consulted only for finding-ID continuity (CE-8 → CA-14, CE-12 → CA-01). Prior status statements were not reused. |

## Source trace (exact chain)

`TOOL_REGISTRY` (`tools/registry.ts:380-429`, duplicate guard `:432-441`) → `providerVisibleTools:520` / `exportToolSchemas:586-644` (generated closed schemas `fallbackInputSchema:243`, `input-schema-fallbacks.json` per-tool keys and `COMMON_TOOL_ARG_KEYS:422`) → `availableToolsForState:498-517` / `TOOLS_BY_PHASE:452-468` → `findTool:471` → `invokeTool:798,823` / `invokeToolCore:881` → `validateToolArgs` (`runner/tool-validation.ts:39-71`) / `normalizeToolArgKeys` (`tools/registry-types.ts:276-299`) → handler:
- `apply_certification` `tools/registry/certification.ts:47-158`
- `log_certification_record` `:170-204`
- `get_certifications` `:217-284`
- `reinstate_certification` `tools/registry/compliance.ts:909-1034`

→ engine mutations in `engine/certifications.ts`: `createCertificationApplication:351`, `recordCertificationPractice:390`, `suspendCertification:411`, `reinstateCertification:455`, `resolveCertificationSale:514`, `certificationPremiumPct:182`, `certificationRecordsComplete:226`, `certificationAuditFires:239`, `activeCertifications:153`, `auditCertificationsNight:279`
→ scheduler/Night: `runTick:80-105` → `createStandardSystems:157-217` (finance at `:207`) → `createFinanceSystem.run:94-144` → `settlementSweepsNight:94` (`finance/lending-night.ts:119-126`) → `auditCertificationsNight` → `recordViolation:814` / `inspectionLotteryNight:18`
→ observation: `buildObservation:1669`, `observe-views.ts:634-644,721-733`, `observe-alerts.ts:347,425-447,665-680`, `profit-opportunities.ts:511-516`
→ ledger/scoring: `postLedgerEntry:132`, `accountBalanceCents:194`, `assertLedgerBalanced:214`, `scoreFarmRun:813`, `computeNav:635`
→ invariants: `assertStateInvariants:89-142`, `assertCertifications:672-704`, persisted read revalidation `snapshot-storage.ts:344`.

## Callers searched (source-verified)

- `auditCertificationsNight` — only definition at `certifications.ts:279` and Night call at `lending-night.ts:119`; the Night call passes `certificationsWithTransitional([])`.
- `resolveCertificationSale` — three sale call sites (`markets-tool-sell-spot.ts:269`, `market-channels.ts:651`, `registry-livestock-sales.ts:532`) plus public re-exports; no `settle_elevator` call.
- `certificationAuditFires` — sale loop `certifications.ts:569`, Night loop `:316`, public exports; no other caller.
- `certificationPremiumPct` — only inside `resolveCertificationSale:547,553`.
- `certificationRecordsComplete` — tool read `registry/certification.ts:268`, Night `:311`, sale `:564`, inspection packet `labour-management.ts:396,439`.
- `reinstateCertification` — only `compliance.ts:1006`.
- `hire_inspector` — zero matches in `src/`.
- `compile_audit_packet` — one registry entry (`labor.ts:1343`) calling `applyCertificationInspection:422`.
- Duplicate registrations — one entry each for `apply_certification`, `log_certification_record`, `get_certifications`, `reinstate_certification`, `compile_audit_packet`; uniqueness enforced at `registry.ts:432-441`.

## Gate-by-gate evidence

| Gate | Result | Evidence class |
|---|---|---|
| Exposed | Pass for tool/schema/registration; partial for discovery (audit terms hidden, recovery in wrong domain, no inspector tool by design) | source-verified |
| Reachable | Pass — no hidden state/prerequisite for certification tools; long transitions unreachable inside one horizon by source arithmetic | source-verified |
| Executed | Partial — handlers and Night hook run; Night audits 1/6 programs; deterministic inspection bypass exists | source-verified; runtime not re-probed |
| Effective | Partial — sale price and channel eligibility change; records not evidence-backed; program/product eligibility universal; one outlet unaudited | source-verified |
| Observable + recoverable | Partial — read tools and notices exist; stored vs derived status drift, missing enabling tool, dropped reason IDs, rejected-sale suspend | source-verified |
| Settled + durable | Partial — fees/premiums post once and state survives ticks/year boundary; no certification NAV bucket; fine probabilistic | source-verified |
| Repeatable + economical | Partial — idempotent enrollment and cross-year memory are source-verified; economics not probed and small-acre exploit exists | source-verified arithmetic; runtime not re-probed |

## Lat validation

The repository's `lat check` tool was invoked post-task and returned an undiagnosed failure (`Check failed` with no error detail); the `lat` CLI binary is not present on `PATH` in this environment. No `lat.md/` file was created or edited by this audit, and all deliverables are plain Markdown under `entity-readiness/contractors/certification-auditor/`, so the audit introduced no graph links for validation to resolve.

## Limits

- No seed/ruleset/horizon run was executed; declared envelope is seed `1`, `standard`, default opening farm, 365 days. Profitability figures in `README.md`/`CHANGELOG.md` are committed-artifact evidence only.
- Derivations prove structural impossibility (1/2/3-year transitions inside one 365-day horizon) but cannot prove that any dispatcher path succeeds.
- The absence of a probe means no claim about harness faults, 365-day terminal state, or actual cash/NAV deltas is made.
