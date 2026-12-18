# Verification

> Seed `1` (declared, not executed) · Ruleset `realism_v1` · Opening `standard` · Horizon 365 days / 1,460 ticks
> Evidence: source-verified only; no fixed-seed dispatcher probe was authorized.

## Method

1. Read the prompt in full, then every non-test Markdown file directly under `lat.md/`
   (excluding `lat.md/tests/**` and `lat.md/.cache/**`) plus root `README.md` and
   `CHANGELOG.md`.
2. Traced the perennial-block subsystem source-first: `TOOL_REGISTRY` →
   `providerVisibleTools`/`exportToolSchemas` → `availableToolsForState` →
   `validateToolArgs`/`normalizeToolArgKeys` → `invokeTool` → handler → engine mutation →
   agronomy/Night callers → observation/alerts → ledger/NAV → invariants.
3. Swept call sites for every named engine helper (grep over `src/farmbench`) and read the
   NAV, scoring, lender, storage, transplant, structure and invariant consumers.
4. Consulted prior perennial audits only after forming findings, as historical leads.

## Claim ledger

| Claim | Evidence | Status |
| --- | --- | --- |
| Nine block tools are registered once each (the prompt says "eight") | `registry/perennial-blocks.ts#perennialBlockToolEntries`; `TOOL_BY_NAME` throws on duplicates | source-verified |
| All block tools are provider-visible and phase-gated (`M/A/E`, reads `'*'`) | registry entries + `isAgentAdmitted` | source-verified |
| Apple/grape/peach/cherry cannot bear inside a 365-day run | bearing-age arithmetic in `04-yield-path.md` | source-verified (arithmetic) |
| Strawberry (bearing 1) can harvest and sell in-horizon | `PERENNIAL_PROFILES.strawberry`, `harvestBlock`, `sellPerennialFruitLot` | source-verified |
| The block structure is NAV'd once in `structures`, not in `perennialStands` | `scoring.ts#collectRawSums` lines 790-796, `#cropAssetValues` lines 1462-1503 | source-verified |
| Holding block mark = resale; forced = 0.5 × resale | `structureNavBasisCents`/`structureWriteDownCents` + `FORCED_LIQUIDATION_HAIRCUTS` | source-verified (arithmetic) |
| Removal is holding-NAV neutral | code reading; also pinned by a committed test (not re-run) | source-verified + committed-artifact |
| Three sale refusal codes are unregistered and become `HARNESS_ERROR` | `perennial-blocks.ts` codes vs `tool-codes.ts`; dispatcher lines 1575-1588; session lines 1358-1360 | source-verified |
| Thinning cannot improve the factor | only crop-load term is an over-target penalty | source-verified |
| Disease pressure has no producer | call-site sweep of `recordBlockDiseasePressure` | source-verified |
| `plant_transplants` can bypass block occupancy | `createPlantingWorkOrder`, `useTransplantBatch`, `applyPlantCompletion` | source-verified |
| Cheapest opening block is 24,000,000c vs 15,000,000c cash+line | `scenario.ts` F-001 40 ac, cash/line constants; profile cost | source-verified (arithmetic) |
| Strawberry structure is retained after harvest | `harvestBlock` writes no structure; scoring counts it | source-verified (arithmetic) |
| The committed reference year is unprofitable on all three seeds | `docs/reference/scripted-year-baseline.json` (opening 35,110,638c; profits −23,045,970 / −27,508,202 / −16,597,981) | committed-artifact |
| Prior audits raised the same bearing-horizon issue | `prompt_results/entity-readiness/perennial/*/findings-and-fixes.md` (PA-01, PG-01, …) | historical |

## What was not verified

- **No runtime probe.** No fixed-seed dispatcher call, no tool invocation against a live
  session, no 365-day run. Every claim about a path *succeeding* is source-derived only;
  the audit proves defects and impossibilities, never runtime success.
- **No tests and no check chain.** `bun test`, the aggregate `check`, `reference:check`
  and the validity gates were not run. Tests cited in this report are read as committed
  artifacts, not as current results.
- **No live model provider.** No provider was called or configured.
- **No catalog hash / seed reproduction.** Source-derived numbers use published constants;
  exact cents at a given seed vary with the seeded noise draw and are reported as ranges.
- **One documented count discrepancy.** The scenario prompt says "eight public block
  tools"; current source registers nine (`establish`, `prune`, `thin`, `harvest`, `sell`,
  `record_block_yield`, `remove`, `get_perennial_profiles`, `get_perennial_status`). The
  prompt text is stale relative to source; no tool is duplicated or shadowed.

## Canonical artifacts this audit relies on

- `src/farmbench/engine/state/opening-scenarios.ts#CANONICAL_OPENING_ID` = `standard`;
  opening clock year 0, day 1, morning, tick 0 (`clock.ts#createOpeningClock`).
- `src/farmbench/core/calendar.ts#DAYS_PER_CROP_YEAR` 365,
  `#TICKS_PER_CROP_YEAR` 1,460.
- `src/farmbench/engine/run-config.ts#resolveRunConfig` → `rulesetId: 'realism_v1'`.
- `docs/reference/scripted-year-baseline.json` (dated; ruleset label `standard` is
  historical) for the mixed scripted farm only.

## Limits

This is a source-only audit of one narrow strategy. It establishes wiring, gates,
accounting identities and a bearing-age impossibility from current source. It cannot
establish that any dispatcher path succeeds at runtime, and it does not re-rank the
benchmark. The persona verdict is therefore "partially functional" with an economic
not-viable result for the four named crops inside the scored horizon.
