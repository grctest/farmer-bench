# Stage 1 — Exposed

**Gate:** exactly one registry entry; correct phase/domain; provider-visible; exported schema admits every handler action, argument, alias and required alternative; no placeholder or shadow registration.

## Evidence matrix

| Check | Evidence (exact symbol) | Class |
|---|---|---|
| One lab tool group, wired once | `foodSafetyResidueLabToolEntries` (`src/farmbench/tools/registry/food-safety-residue-lab.ts:496`) spread once into `TOOL_REGISTRY` (`src/farmbench/tools/registry.ts:154`) | source-verified |
| Duplicate names impossible at load | `TOOL_BY_NAME` construction throws on duplicate (`src/farmbench/tools/registry.ts:908-917`); three distinct names `run_residue_test`, `cancel_residue_test`, `clear_honey_residue` (tool file:187, 395, 444) | source-verified |
| Provider-visible | `providerVisibleTools()` filters `placeholder`/`agentSafe` only (`registry.ts:968`); none of the three is marked placeholder; `exportToolSchemas()` maps that same set (`registry.ts:1157-1171`) | source-verified |
| Correct phase/domain | `run_residue_test`/`cancel_residue_test` phase `M/A/E`, domain `observe` (tool:190,398); `clear_honey_residue` phase `M/A/E`, domain `apiary` (tool:447) | source-verified |
| Schema admits sample/lot + test kind | `run_residue_test.inputSchema` closed object, properties `lotId`, `productId`, `testKind` (enum `antibiotic-screen`/`foreign-matter`), `sampleId`; required `['lotId','testKind']` (tool:193-206) | source-verified |
| No caller self-certification | `FORBIDDEN_RESULT_ARGS` + `ignoredResultArgs()` reject/echo `passed`, `result`, `outcome`, `feeCents`, `fineCents` (tool:29-41,234-239) | source-verified |
| Engine identity exposed once | `residueTestRequired` (`food-safety.ts:47`), `residueTestOutcome` (`:252`), `RESIDUE_TEST_FEE_CENTS` (`:239`), `RESIDUE_TEST_FINE_CENTS` (`:231`) are single exported authorities; `RESIDUE_TESTED_PRODUCTS` (`:17`) is the one product set | source-verified |
| Discovery before committing | `get_residue_status` (`quotes.ts:815`, phase `*`, readOnly) exposes required/risk/failing lot ids/fine using the same `residueTestAcrossLots`; `get_food_safety_status` (`w3-read-tools.ts:401`) exposes withdrawal, lineage, holds, apiary block and `RESIDUE_TEST_FINE_CENTS` (`:482`) | source-verified |
| Fee/fine discoverable | Tool description states fee is rule-derived (tool:191-192); status tools publish the fine constant; no caller fee/fine argument exists | source-verified |

## Complete trace

- **Public tool/action + schema:** `run_residue_test` (domain `observe`, action `run_residue_test`, phase `M/A/E`, closed schema above), `cancel_residue_test` (`:392-409`, required `lotId`), `clear_honey_residue` (`:441-458`, properties `colonyId`, `verified`).
- **Registration/availability predicate:** one spread at `registry.ts:154`; `availableToolsForState` (`registry.ts:1054`) applies `isAgentAdmitted`, `available`, `prerequisite`, phase and the `LIVESTOCK_ONLY_TOOLS` gate; none of the three names is in that set, so they are visible from the opening state (no hidden state prerequisite).
- **Handler:** `runResidueTest` (tool:207-384), `cancelResidueTest` (tool:410-432), `clearHoneyResidue` (tool:459-491).
- **Engine mutation:** fee ledger post + `withPersistedResidueResults` (tool:282-303); colony flag via `clearApiaryResidueViolation` (tool:465).
- **Scheduler/Night caller:** none needed — these are synchronous tool actions; the lab does not create work orders or bind labour/machine capacity (scope guardrail satisfied).
- **Persisted state & invariants:** `lot.residueTestResult` (`state/storage-state.ts:186`, validated by `invariants.ts:473-508`), `marketSalePaths.residueFinePosted` (`state/types.ts:306`, validated by `invariants-extra.ts:3187-3194`), apiary `chemicalResidueViolation` (`invariants-livestock.ts:742`).
- **Observation/alert:** `get_residue_status`, `get_food_safety_status`, herd withdrawal detail (`observe-views.ts#herdWithdrawalClocks`).
- **Ledger/NAV settlement:** `RESIDUE_TEST_FEE_CENTS` to `professional_fees`/`cash` (tool:283-295); residue NAV bucket `RESIDUE_NAV_PASS_CREDIT_CENTS`/`FAIL_WRITE_DOWN_CENTS` (`scoring.ts:557-561`).
- **Exact source symbol:** `src/farmbench/tools/registry/food-safety-residue-lab.ts#foodSafetyResidueLabToolEntries`.

## Assessment

**Pass.** Identity, schema and discovery are clean; no shadow registration lets a caller self-certify a negative result. Residual schema-honesty issue with `clear_honey_residue.verified` is tracked as FSL-02, and inert `testKind` as FSL-07 — neither breaks exposure.
