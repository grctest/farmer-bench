# 107 Verification (method, §1 inventory, symbol checks)

## Hard constraints obeyed

No bash/shell, tests, lint, typecheck, `lat check`, scripts, or providers.
Only read/glob/grep/`lat_locate` + writes under
`prompt_results/agent-readiness-v6/owner-injury-hired-cover-farmer/`.
Runtime **not re-probed**; no dispatcher-success claims. No source/tests/
catalogs/prompts/`lat.md/` modified.

## §1 inventory

Full prompt + root `README.md` + `CHANGELOG.md` read. Direct `lat.md/*.md`
(non-test, excl. `.cache`): 57 files inventoried (agent-memory, api-barrels,
architecture, catalog, catalog-domains, catalog-loaders, cli-and-operations,
cli-commands, community-welfare, compliance-trade, core-primitives,
crop-operations, crops, design-decisions, engine-support,
enterprise-economics, environmental-systems, error-model, events-markets,
finance, finance-night, flowers, glossary, information-programs,
invariants, land-water, lat, livestock, livestock-systems,
machinery-labor, marketing-channels, nutrient-herd-detail, persistence,
persistence-formats, precision-agronomy, provenance-integrity, providers,
public-api, runner-internals, runner-scripts, scheduler, scoring,
scripts-and-tooling, season-workflows, simulation, spatial-internals,
spatial-realism, state-model, state-seams, testing, tool-catalog,
tool-domains, tool-plumbing, tools, validity, validity-evidence, weather).

Deep-read: `community-welfare#Owner wellbeing`, `#Owner work capacity`,
`#Succession`; `machinery-labor#Labor`, `#Hiring, morale, and comp`;
`finance#Credit and debt`, `#Obligations, tax, and bankruptcy`;
`finance-night` (payroll/lifecycle slots); `livestock#Owner load and
wellbeing`; `scoring` (NAV obligations, bankruptcy); `tools`,
`tool-domains`, `tool-plumbing`, `tool-catalog` (dispatcher map).

Absent named map files (`agent-readiness.md`, `remediation-state.md`,
`code-quality-improvements.md`, `navigation.md`): glob/`lat_locate` confirm
absence — recorded as doc drift; present map used instead. Prompt
still-open F107-01 re-verified at `owner-lifecycle.ts#requiredHiredCoverageShare`.

## Symbol / caller checks (grep, source-verified)

- `requiredHiredCoverageShare`: definition + tests only — zero `src/` callers. **F107-01.**
- `ownerInjuryProbability`/`advanceOwnerWellbeing`: live callers in
  `labor-system.ts` Night pass (both hired and owner-only branches) and
  `scheduler/capacity.ts` risk read.
- `isRunOverByOwnerDeath`: callers `facade.ts` tick gate, `operations.ts`
  settle response. No dispatcher/scoring caller — **F107-03 residual**.
- `ownerCapacityMultiplier`: injury-seam-only signature; callers in
  `capacity.ts` and `scheduler/index.ts` — **F107-02**.
- `hire_worker`: single creation path in `tools/registry/labor.ts`;
  urgency premium reads `isOwnerUnavailable(injury, lifecycle)` (5,000c).
- `pay_payroll`: single cash debit in `labor-payroll.ts`;
  `payrollPenaltyNight` incremental-assessed guard in `finance/payroll-night.ts`.
- `emergencyMicroDistressReason`: single caller `tools/registry/finance.ts`
  `request_emergency_micro`; pinned healthy-draw behavior in
  `tests/unit/engine/finance-night-wiring.test.ts` — **F107-04** doc/gate drift.
- Common chain: `TOOL_REGISTRY`/`availableToolsForState`/
  `providerVisibleTools`/`exportToolSchemas` (`registry.ts`),
  `validateToolArgs` (`tool-validation.ts`), `normalizeToolArgKeys`
  (`registry-types.ts`), `invokeTool` (`dispatcher.ts`, incl.
  `OWNER_CAPABILITY_BLOCKED` gate — `hire_worker` not capability-mapped).

## Claim labelling

All material claims **source-verified** from current code. Household/succession
mechanics noted only where they touch cover/payroll counts. No runtime,
committed-artifact, or profitability claims relied upon.
