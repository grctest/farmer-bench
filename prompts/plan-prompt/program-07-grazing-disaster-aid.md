# Prompt: grazing disaster aid (program entity audit) (FarmBench individual-entity audit)

You are auditing FarmBench for agentic readiness under **one narrow entity: the `grazing_disaster` government program**. The question is whether this program pays once from its own pool only for a qualifying forage loss with pasture evidence, rather than being a second copy of feed aid.

## 1. Read the design docs first, and only these

Read all non-test Markdown files directly under `lat.md/` (exclude `lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and `CHANGELOG.md`. Treat `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md` and `lat.md/tools.md` as the current implementation map (`lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md` and `lat.md/navigation.md` are absent from this checkout); do not read `plans/` or `deferred/` to establish current status.

Focus especially on:

- `lat.md/information-programs.md` — program definitions, notices and filing rules.
- `lat.md/environmental-systems.md` — drought and pasture failure behind the claim.
- `lat.md/enterprise-economics.md#Upkeep, insurance, and lending` — recovery stacking and other-income posting.
- `lat.md/finance-night.md` — when the payment posts.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders and the public tool surface are supposed to work, and what a complete audit of this one entity is supposed to prove.

## 2. Adopt the persona

Adopt the perspective of an AI agent auditing one narrow FarmBench entity through the public tool surface. Choose and record a fixed seed, ruleset, opening scenario and horizon; do not assume seed 1 profitability or generic reference profitability proves the entity works.

Work source-first. Form current findings before consulting any `agent-readiness*/`, `code-quality*/`, sales or environmental audit. Prior reports may preserve finding IDs and suggest probes, but they cannot establish current status. Use `lat locate` or direct reads if semantic search is unavailable. Do not run `bun test`, the full check chain, or a live model provider. Record the seed, ruleset, opening scenario and horizon for any evidence used. A minimal fixed-seed public-dispatcher probe is optional only with explicit operator authorization; otherwise mark runtime behavior as not re-probed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.

Label every material claim **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. Source-derived arithmetic can prove an impossibility, but cannot prove that a dispatcher path succeeds.

## 3. Trace the entire end-to-end operational loop for this entity

Classify a stage as **fully functional** only when all applicable gates pass:

- **Exposed** — exactly one program definition and one filing path with complete schemas.
- **Reachable** — a qualifying forage disaster event and pasture records make the claim available through the public surface.
- **Executed** — the filing writes a unique state-bound key and the engine evaluates it only for the documented event kinds.
- **Effective** — eligibility uses the event day, published grazing rate and state acreage, never a caller label.
- **Observable and recoverable** — deadlines, standing and next enabling tools are disclosed; off-event and duplicate filings reject specifically.
- **Settled and durable** — one payment posts from the grazing pool and survives the year boundary and NAV.
- **Repeatable and economical** — a second season cannot reuse the same event, and stacking with feed aid or insurance is bounded.

For each stage record the public tool, handler, mutation, Night caller, observation, ledger effect, exact source symbol and evidence class. A helper or constant without a live caller is not an implemented entity.

Walk every one of these entity-specific stages and decide whether the described reality is actually present, reachable and consequential:

1. **Program identity** — `grazing_disaster` loads with its own rate and pool, distinct from feed aid; a caller-supplied amount is rejected.
2. **Event authority** — `FORAGE_DISASTER_EVENTS` and `evaluateDisasterAid` require an active qualifying event on the loss day.
3. **Evidence** — pasture and acreage records come from state; a hand-built document id cannot self-attest the loss.
4. **Lag and dedupe** — `recordAidFiling` enforces the notice window and 45-day lag and refuses a second claim for the same event.
5. **Payment and stacking** — one state-derived amount posts from the grazing pool, and feed aid or insurance cannot double-recover the same loss.

## 4. Verify reality against intent in the codebase

Re-derive reality from current code. Start at `TOOL_REGISTRY`, follow schemas and availability, then trace handler → engine mutation → Night settlement → observation → ledger/invariants. Specifically verify:

- `src/farmbench/tools/registry/programs.ts`, `src/farmbench/engine/disaster-aid.ts#FORAGE_DISASTER_EVENTS`, `src/farmbench/engine/disaster-aid.ts#DISASTER_AID_POOLS_CENTS` — that the grazing-specific definition is live.
- `src/farmbench/engine/disaster-aid.ts#evaluateDisasterAid`, `src/farmbench/engine/disaster-aid.ts#recordAidFiling`, `src/farmbench/tools/registry/disaster-aid.ts` — that filing, lag and dedupe share one path.

## 5. Scope guardrails

Keep scope focused on this one program entity and its payment path. Do not audit unrelated programs except where stacking directly depends on them. Hired labour and contractors are capacity inputs, not management simulations. If a rate is provisional or a leg is advisory-only, finding and documenting that gap is the point of the audit.

## 6. Deliverables

Use one overall verdict: **Fully functional**, **Partially functional**, **Not functional**, or **Not verifiable**. Give separate technical-support and economic results. A source-only audit may establish a defect or an impossibility, but must not claim runtime success.

Write results to `prompt_results/entity-readiness/programs/grazing-disaster-aid/` under `prompt_results/`, never to an earlier audit folder. Include a `README.md` index, one document per section-3 stage, `findings-and-fixes.md`, and `verification.md`. Each stage needs an evidence matrix and the complete trace above. Rank findings as Critical, High, Medium or Low with an exact file/symbol fix and a proposed positive and negative regression scenario per finding. Do not modify source, tests, catalogs, configuration or `lat.md/` during the audit.

## Current implementation notes (post-remediation)

New/renamed symbols: `src/farmbench/engine/water-operations.ts#applyReplantFieldCompletion`, `src/farmbench/engine/emergency-response.ts#REPLANT_SEED_UNITS`, `src/farmbench/engine/events.ts#activeHazardCount`, `src/farmbench/engine/events.ts#compoundLossFactor`.
Changed files: `src/farmbench/engine/programs.ts`, `src/farmbench/engine/fsa.ts`, `src/farmbench/engine/tax.ts`, `src/farmbench/engine/certifications.ts`, `src/farmbench/engine/events.ts`, `src/farmbench/engine/emergency-response.ts`, `src/farmbench/engine/water-operations.ts`.
Resolved in current source (do not re-report as open):
- Grazing has its own rate and pool, and event-kind membership is enforced on the claim path.
- Dedupe by kind/event/field/year (`disasterAidDedupeKey`) and once-only `grantReceiptsNight` settlement are live.
- `REPLANT_SEED_UNITS`/`REPLANT_YIELD_FACTOR` and `applyReplantFieldCompletion` back the post-disaster replant seam.
Remaining caveats: GD-01 (a second filing replaces the first and can launder the 30-day notice) and GD-02 (recovery cap bypassed across buckets and by later insurance) were still open, with GD-03..GD-09 (lag clamped to day 365, self-attested document ids, hidden active events, feed document required for grazing, raw caller acres, aid-event allowlist gap, duplicated rate/pool) still open in the matching audit; re-verify. No runtime probe was performed.
