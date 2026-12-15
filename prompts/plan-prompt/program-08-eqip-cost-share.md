# Prompt: EQIP cost-share (program entity audit) (FarmBench individual-entity audit)

You are auditing FarmBench for agentic readiness under **one narrow entity: the `eqip` conservation cost-share program**. The question is whether preapproval, conservation eligibility, the 50% share and the CRP stacking conflict are enforced by one state-bound path, rather than a flat grant available on demand.

## 1. Read the design docs first, and only these

Read all non-test Markdown files directly under `lat.md/` (exclude `lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and `CHANGELOG.md`. Treat `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md` and `lat.md/tools.md` as the current implementation map (`lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md` and `lat.md/navigation.md` are absent from this checkout); do not read `plans/` or `deferred/` to establish current status.

Focus especially on:

- `lat.md/information-programs.md` — program definitions, preapproval and payment lag.
- `lat.md/compliance-trade.md#Certifications` — conservation practice evidence.
- `lat.md/environmental-systems.md` — practice boundaries for nutrient and habitat work.
- `lat.md/enterprise-economics.md#Ancillary income` — how a cost-share payment reaches income and NAV.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders and the public tool surface are supposed to work, and what a complete audit of this one entity is supposed to prove.

## 2. Adopt the persona

Adopt the perspective of an AI agent auditing one narrow FarmBench entity through the public tool surface. Choose and record a fixed seed, ruleset, opening scenario and horizon; do not assume seed 1 profitability or generic reference profitability proves the entity works.

Work source-first. Form current findings before consulting any `agent-readiness*/`, `code-quality*/`, sales or environmental audit. Prior reports may preserve finding IDs and suggest probes, but they cannot establish current status. Use `lat locate` or direct reads if semantic search is unavailable. Do not run `bun test`, the full check chain, or a live model provider. Record the seed, ruleset, opening scenario and horizon for any evidence used. A minimal fixed-seed public-dispatcher probe is optional only with explicit operator authorization; otherwise mark runtime behavior as not re-probed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.

Label every material claim **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. Source-derived arithmetic can prove an impossibility, but cannot prove that a dispatcher path succeeds.

## 3. Trace the entire end-to-end operational loop for this entity

Classify a stage as **fully functional** only when all applicable gates pass:

- **Exposed** — exactly one program definition and one application tool with complete schemas.
- **Reachable** — a real field, a conservation practice and preapproval make the program available through the public surface.
- **Executed** — the application writes a unique state-bound record and the engine evaluates it on the documented lag.
- **Effective** — the share is derived from actual practice cost and the published percentage, never a caller-declared amount.
- **Observable and recoverable** — preapproval status, due day and next enabling tool are disclosed; a post-practice application or CRP conflict rejects specifically.
- **Settled and durable** — one payment posts to the ledger and survives the year boundary and NAV.
- **Repeatable and economical** — a second field or season cannot double-claim the same practice acre.

For each stage record the public tool, handler, mutation, Night caller, observation, ledger effect, exact source symbol and evidence class. A helper or constant without a live caller is not an implemented entity.

Walk every one of these entity-specific stages and decide whether the described reality is actually present, reachable and consequential:

1. **Program identity** — the `eqip` definition loads with its share, lag and practice scope; a caller-supplied rate is rejected.
2. **Preapproval** — the practice must be approved before work begins; a retroactive application fails with a specific code.
3. **Conservation gate** — `evaluateExtendedProgram` checks eligible practice and field state from stored evidence.
4. **Stacking conflict** — `programStackingConflict` rejects an eqip claim on acreage already enrolled in CRP for the same practice year.
5. **Payment and provenance** — a single state-derived share posts after the documented lag; any divergence between the tool rate and the calibrated band is a finding, not a silent reconciliation.

## 4. Verify reality against intent in the codebase

Re-derive reality from current code. Start at `TOOL_REGISTRY`, follow schemas and availability, then trace handler → engine mutation → Night settlement → observation → ledger/invariants. Specifically verify:

- `src/farmbench/tools/registry/programs.ts`, `src/farmbench/engine/programs.ts#evaluateExtendedProgram`, `src/farmbench/engine/programs.ts#programStackingConflict` — that the definition and gates are live.
- `src/farmbench/engine/calibrated-finance.ts#CALIBRATED_PROGRAMS`, `src/farmbench/engine/programs.ts#allocateExtendedPrograms` — that the published cost-share band and allocation agree with what is actually paid.

## 5. Scope guardrails

Keep scope focused on this one program entity and its payment path. Do not audit unrelated programs except where stacking directly depends on them. Hired labour and contractors are capacity inputs, not management simulations. If allocation is advisory-only or a rate diverges, finding and documenting that gap is the point of the audit.

## 6. Deliverables

Use one overall verdict: **Fully functional**, **Partially functional**, **Not functional**, or **Not verifiable**. Give separate technical-support and economic results. A source-only audit may establish a defect or an impossibility, but must not claim runtime success.

Write results to `prompt_results/entity-readiness/programs/eqip-cost-share/` under `prompt_results/`, never to an earlier audit folder. Include a `README.md` index, one document per section-3 stage, `findings-and-fixes.md`, and `verification.md`. Each stage needs an evidence matrix and the complete trace above. Rank findings as Critical, High, Medium or Low with an exact file/symbol fix and a proposed positive and negative regression scenario per finding. Do not modify source, tests, catalogs, configuration or `lat.md/` during the audit.

## Current implementation notes (post-remediation)

New/renamed symbols: `src/farmbench/engine/infrastructure-service.ts#fieldInfrastructureServiceFactor`, `src/farmbench/engine/tax.ts#recordedTaxElectionAssetClass`, `src/farmbench/engine/certifications.ts#certificationHabitatWorkRecorded`.
Changed files: `src/farmbench/engine/programs.ts`, `src/farmbench/engine/fsa.ts`, `src/farmbench/engine/tax.ts`, `src/farmbench/engine/certifications.ts`, `src/farmbench/engine/events.ts`, `src/farmbench/engine/emergency-response.ts`, `src/farmbench/engine/water-operations.ts`.
Resolved in current source (do not re-report as open):
- Audit resolved items hold: `evaluateExtendedProgram` returns documented rejection codes and `apply_grant` writes a state-bound record settled once by `grantReceiptsNight`.
- Stacking conflict includes `eqip:crp` in both `apply_grant` and `evaluateExtendedProgram`.
- `fieldInfrastructureServiceFactor` is exported but has no EQIP caller; practice condition is judged from completed work orders and expenses (EQ-05).
Remaining caveats: EQ-03 (preapproval can be obtained after the practice work) was still High/OPEN, with EQ-01/EQ-02/EQ-04/EQ-05/EQ-06/EQ-07 (rate-lag divergence, over-broad cost basis, non-live `allocateExtendedPrograms`, unused service factor, narrow conservation gate, unbounded preapproval practice) still open in the matching audit; re-verify before closing. No runtime probe was performed.
