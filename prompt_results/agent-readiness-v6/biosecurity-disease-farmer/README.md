# Biosecurity / reportable-disease farmer — agent-readiness audit (v6)

## Overall verdict

**Partially functional.**

- **Technical support:** **Partially functional.** The biosecurity tool surface is registered, provider-visible and dispatchable, the Night disease/SEIR/predation systems run from live callers, the authoritative sale gate is invoked before mutation at all seven livestock sale outlets, and depopulation posts once with indemnity. Three material defects and two drift items remain (see below); the most important is that the reportable standstill radius / HPAI control-zone distance checks have no live caller and fail open for non-poultry herds.
- **Economic viability:** **Not verifiable from source alone.** No fixed-seed dispatcher probe was authorized (see `verification.md`), so no runtime profit claim is made. Source-derived arithmetic shows containment is cost-bearing (paid vaccination, standstill freezes sales) and that depopulation indemnity is 50% of removed book value — i.e. a loss-mitigation path, not a profit mint — but whether a 365-day contained-herd season is profitable is a runtime question.

One verdict is used for the whole audit, with technical and economic results reported separately as required.

## Evidence basis and scope

- **Prompt file:** `prompts/scenario-prompts/53-biosecurity-disease-farmer.md` (read in full).
- **Design docs read:** all non-test Markdown directly under `lat.md/` was enumerated; the focus set (`livestock-systems.md`, `livestock.md`, `nutrient-herd-detail.md`, `compliance-trade.md`, `finance.md`, `tool-catalog.md`, `tool-plumbing.md`, `tools.md` [via catalog/plumbing cross-links], `tool-domains.md`, `lat.md`, `provenance-integrity.md`) plus root `README.md` and `CHANGELOG.md` were read. `plans/` and `deferred/` were not read. `lat.md/tests/**` and `lat.md/.cache/**` were excluded.
- **Runtime probe:** **not performed.** No `bun test`, full check chain, live model provider, or fixed-seed dispatcher probe was run (operator restriction and no explicit probe authorization). All runtime claims are therefore **not re-probed**; every material claim below is labelled **source-verified**, **committed-artifact** or **historical** as appropriate.
- **Prior report:** the target folder was empty at the start of this run. The only prior lead is the prompt's own "Current implementation notes (post-remediation)" (BF-01/BF-02/BF-03 resolved; one Medium open). Those are treated as **historical** and re-derived from current source; see `findings-and-fixes.md#Resolved-since-prior-audit`.

## Recorded evidence context

| Field | Value | Evidence class |
|---|---|---|
| Seed | 1 (prompt's example fixed seed; not re-probed) | source-verified (config), runtime not re-probed |
| Ruleset id | `realism_v1` (`src/farmbench/engine/run-config.ts#resolveRunConfig`, line 233) | source-verified |
| Livestock detail | `individual` (forced by `resolveRunConfig`, line 235) | source-verified |
| Opening scenario | Canonical starting farm: one layer herd `H-001`, 60 head, value 48,000 cents, no movements, no certifications (`src/farmbench/engine/scenario.ts#LIVESTOCK` lines 223-237; `buildStartingState` line 540, spread at line 789) | source-verified |
| Active domains | Livestock active at open (`state.livestock.length > 0`); apiary empty; livestock-only mutations gated by `hasDomain(state,'livestock')` (`src/farmbench/tools/registry.ts#availableToolsForState`) | source-verified |
| Horizon | 365 days, 4 phases/day, 1,460 ticks (README.md line 13; `lat.md/simulation.md`/`season-workflows.md`) | committed-artifact + source-verified |
| Active Night pass | `advanceHerdForTick`, `advanceHerdDetail`, `advancePredationNight`, `runHealthDiagnostic`-adjacent passes; `assertSummaryInvariants` runs every tick and `assertStateInvariants` at night close (or every tick when `validateAlways`), because `facade.ts#endPhase` forwards `validate:false` on non-night phases (`src/farmbench/engine/tick.ts` 109-118; `lat.md/simulation.md` 23) | source-verified |

## Evidence-class legend

- **source-verified** — derived by direct reading of current source symbols in this audit.
- **committed-artifact** — a claim in committed docs/changelog or a generated manifest; dated evidence, not proof of today's runtime behaviour.
- **runtime-probed** — would require a live dispatcher run; none was performed.
- **historical** — from prior audit notes in the prompt or past report; used only as a lead.

## Findings by severity

| ID | Severity | Title |
|---|---|---|
| BF-BIO-01 | High | Standstill radius / HPAI control-zone distance gate has no live caller; non-poultry herds fail open |
| BF-BIO-02 | High | Caller-created reportable orders on healthy herds unlock standstill + depopulation indemnity (only HPAI is guarded) |
| BF-BIO-03 | High | `clinicalSick` never clears for an untreated herd (`clinicalRecoveryComplete` returns false at zero treatments) |
| BF-BIO-04 | Medium | Advertised reportable-pathogen closed set (`REPORTABLE_PATHOGENS`) is narrower than the accepted set (`isNotifiablePathogen`) |
| BF-BIO-05 | Low | Biosecurity notices carry no `enablingTool` and are absent from `NOTICE_TOOL_BY_CODE` |
| BF-BIO-06 | Low | `manage_livestock` advertised action enum omits seven dispatchable action aliases |

Counts: **High 3, Medium 1, Low 2, Critical 0.**

Resolved since prior audit: BF-01, BF-02, BF-03 (old IDs) — see `findings-and-fixes.md`.

## Document index

| File | Section-3 stage |
|---|---|
| `orientation.md` | 3.1 Orientation — status, movement, inspect, standstill reads |
| `prevention.md` | 3.2 Prevention — vaccination, health programme, predation/hygiene/disposal |
| `arrival-control.md` | 3.3 Arrival control — purchase, arrival standstill, certificate, evasion |
| `outbreak.md` | 3.4 Outbreak — Night disease, SEIR, reportable order |
| `standstill-and-sale-gates.md` | 3.5 Standstill and sale gates — all outlets, gate parity |
| `depopulation.md` | 3.6 Depopulation — plan, head/value removal, indemnity, notices |
| `profit.md` | 3.7 Profit — cash/NAV reconciliation, repeatability, economics |
| `findings-and-fixes.md` | Severity-ranked findings, exact fixes, regression scenarios, resolved-since-prior-audit |
| `verification.md` | What was source-verified, what was not re-probed, evidence classes |

## Scope guardrails honoured

Home life, succession, routine-care scheduling, ration formulation, breeding and price strategy were not audited except where a containment decision directly touches them. The lens is whether biosecurity and outbreak handling are live and economical.
