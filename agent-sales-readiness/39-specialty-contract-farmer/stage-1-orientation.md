# Stage 1 — Orientation

The agent needs to learn, before it acts, which specialty programmes exist, what documents each requires, whether its contract has all of them filed, and which tool advances each gate. Terms and tool descriptions are genuinely readable, and the bound settlement path returns `enablingTool` pointers on rejection. The observation layer is weaker: it publishes at most eight generic profit levers, and the only specialty lever is the *terminal* `settle_specialty_contract`; the sign/file/sample tools never appear as opportunities.

## What works

- `get_specialty_terms` (`src/farmbench/tools/registry/markets-specialty.ts:484-525`, `phase: '*'`) returns every programme id with no argument, or the full `SpecialtyProgrammeTerms` record — `documents`, `premiumText`, `obligations`, `traps` — from the live table (`specialty-contracts.ts:335-346,430-529`). `sign_specialty_contract` also returns `...terms` in its `OK` data (`markets-specialty.ts:336-342`). [[lat.md/marketing-channels#Specialty contracts]]
- Rejections name their enabling tools: `UNKNOWN_PROGRAMME` → `get_specialty_terms` (`:303-307`), `UNKNOWN_CONTRACT` → `sign_specialty_contract` (`:364-369`), invalid/missing document → `get_specialty_terms` / `file_specialty_document` (`:371-382, 659-675`), identity failures → `sample_lot` (`:882-884,942-944,972-974`). `tests/unit/engine/ip-identity-state-gates.test.ts:205-230` verifies `sample_lot` persists derived evidence.
- `get_profit_levers` (`src/farmbench/tools/registry/profit-levers.ts:13-44`) publishes the same opportunity catalog as the observation view, and `PROFIT_OPPORTUNITIES` includes a `specialty_sale` lever with `tool: 'settle_specialty_contract'` and `requires: 'a specialty contract and a matching lot'` (`src/farmbench/engine/profit-opportunities.ts:42-46`) ([[lat.md/tools#Observations]]).

## What is broken or missing for an AI agent

- **No orientation to the gate chain.** `PROFIT_OPPORTUNITIES` has no entry for `get_specialty_terms`, `sign_specialty_contract`, `file_specialty_document` or `sample_lot`; an agent that only reads `get_observation`/`get_profit_levers` sees a sell action with no way to discover the prerequisite document/sample actions (`profit-opportunities.ts:16-46`; `observe.ts:1215-1222`) (F-08).
- **The lever can be crowded out.** Observation publishes `visibleOpportunities.slice(0, 8)` (`src/farmbench/engine/observe.ts:44-45,1120,1215-1222`), while `specialty_sale` gets relevance 20 only for a `malting`-grade lot and 0 otherwise (`profit-opportunities.ts:518-519`). In a normal cash-positive farm, ten unrelated levers (crop 30, bootstrap/machine/coop/custom/risk levers 25) rank above it, so even a conforming specialty lot is not guaranteed an observation slot. [[lat.md/tools#Observations]] The design doc says "up to four" (`lat.md/tools.md:24`), while the source constant is eight — documentation drift that makes the observation budget even harder to reason about.
- **Filed-document state is not an evidence view.** `file_specialty_document` only appends a document id string to `contract.documents` (`markets-specialty.ts:391-395`); it does not check an isolation record, cleanout log or sample record. There is no read tool that projects `signedSpecialtyContracts` completeness into `buildObservation`, so the agent must infer gate state from failed settlement calls (F-04).

## How to fix

- Add four `ProfitOpportunity` rows (`specialty_terms`, `specialty_sign`, `specialty_file`, `specialty_sample`) with `tool` names and concrete `requires` strings, and give `specialty_sale` relevance ≥30 when a signed contract or sampled lot exists so it survives the eight-item cut.
- Project a `specialty` block into `Observation` from `signedSpecialtyContracts`: contract id, programme, `missing` documents, `sample_lot` result and `enablingTool` for the next step.
- Reconcile `lat.md/tools.md` (currently "up to four") with `MAX_OBSERVED_OPPORTUNITIES = 8` so agents and auditors reason about the same surface.

## Evidence

Source-verified: `markets-specialty.ts:92-97,281-525,659-675,882-884`; `specialty-contracts.ts:335-346,430-529`; `profit-opportunities.ts:16-46,518-519,526-540`; `observe.ts:44-45,667,1120,1215-1222`; `profit-levers.ts:13-44`; `lat.md/tools.md:24`. Runtime probe unavailable — see [stage-7-probe.md](stage-7-probe.md) and the folder README. Wiki links: [[lat.md/marketing-channels#Specialty contracts]], [[lat.md/tools#Observations]], [[lat.md/tool-catalog#Info, compliance, and systems]].
