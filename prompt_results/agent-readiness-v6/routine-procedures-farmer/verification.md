# Verification — routine-procedures (68)

## Hard constraints honoured

No bash/shell, tests, lint, typecheck, `lat check`, scripts, or providers.
Tools: read, glob, grep, lat_locate, write only under
`prompt_results/agent-readiness-v6/routine-procedures-farmer/`.
Runtime **not re-probed**; claims are source-verified / committed-artifact /
historical only.

## §1 reading

All Markdown directly under `lat.md/` enumerated by glob (58 files; tests and
`.cache` excluded). Prompt-named `agent-readiness.md`, `remediation-state.md`,
`code-quality-improvements.md`, `navigation.md` are **absent** under `lat.md/`
direct in the current tree. `README.md` + `CHANGELOG.md` read in full.
Focused in-full reads: `livestock-systems.md` (Routine procedures, Welfare),
`livestock.md`, `nutrient-herd-detail.md`, `tool-catalog.md`,
`tool-plumbing.md`, `tools.md`, `tool-domains.md`, `compliance-trade.md`
(Food safety), `finance.md` (Ledger), plus workforce sections via source.
Remaining §1 files inventoried by glob only — stated deviation under the
no-shell constraint. No `plans/`/`deferred/` read.

## Source trace

`TOOL_REGISTRY` (`registry.ts:130-211` assembly incl. livestock/workforce) →
`providerVisibleTools`/`exportToolSchemas` (`registry.ts:771-854`) →
`availableToolsForState` (`registry.ts:745-764`, `LIVESTOCK_ONLY_TOOLS` does
not list manage_livestock — gated instead by entry `available`/
`prerequisite` in `livestock.ts:92-93`) → `fallbackArgKeysFor`
(`input-schema-fallbacks.ts:966-985`; `skill` filtered for manage_livestock)
→ `normalizeToolArgKeys` (`registry-types.ts:358-399`) →
`validateToolArgs` + dispatcher phase gate → handlers
(`registry-livestock.ts#manageLivestock` 375-401 fallthrough;
`registry-livestock-husbandry.ts#routineProcedureHusbandry`) → engine
(`routine-husbandry.ts` whole file; `workforce.ts# setWorkerSpecialty/
attemptCertification`; `livestock-health.ts#recordTreatment/
checkLivestockSaleAllowed`; `livestock-welfare.ts#welfareIndex/
procedureSaleMultiplier`; `livestock-sale-gate.ts#procedureAdjustedSaleCents`)
→ observation (`observe.ts:515-527`, animal-care welfare report) → ledger
(`postLedgerEntry` in engine) → invariants (`invariants-extra.ts:558-572`).

Caller/reader greps (grep-verified): `followUpDueDay` (2 hits: decl+write),
`procedureMultiplier` (2 hits: decl+write), `procedureAdjustedSaleCents`
(2 call sites + def), `husbandryProcedureScore` (welfare + multiplier),
`pen_cleaning` in tools/livestock (0 hits), `MANAGE_LIVESTOCK_ACTIONS`
(1 hit: definition).

## Limits

1. Minified `input-schema-fallbacks.json` (5-line file) not readable via
   allowed grep (record >64KiB); provider admission of `operatorId` for
   manage_livestock rests on TS COMMON keys (`operatorId` listed,
   `input-schema-fallbacks.ts:796`) — verified TS-side.
2. Second-cycle/365-day completion source-traced only; not runtime-probed.
3. Economic stage uses traced constants only; no catalog per-head prices traced.
4. No `lat check` run (hard constraint), per instructions.
