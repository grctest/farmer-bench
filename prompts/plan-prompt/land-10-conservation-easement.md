# Prompt: conservation easement (land enterprise entity) (FarmBench individual-entity audit)

You are auditing FarmBench for agentic readiness under **one narrow entity: the conservation easement land enterprise**. The question is whether enrolling acreage really removes it from cropping, pays the published annual amount once, and claws back the documented share on early exit, rather than being a label on the parcel.

## 1. Read the design docs first, and only these

Read all non-test Markdown files directly under `lat.md/` (exclude `lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and `CHANGELOG.md`. Treat `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md` and `lat.md/tools.md` as the current implementation map (`lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md` and `lat.md/navigation.md` are absent from this checkout); do not read `plans/` or `deferred/` to establish current status.

Focus especially on:

- `lat.md/land-water.md` — land enterprises, leases and parcels.
- `lat.md/enterprise-economics.md#Ancillary income` — easement income and NAV.
- `lat.md/environmental-systems.md` — stewardship duties behind the payment.
- `lat.md/finance-night.md` — annual payment posting.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders and the public tool surface are supposed to work, and what a complete audit of this one entity is supposed to prove.

## 2. Adopt the persona

Adopt the perspective of an AI agent auditing one narrow FarmBench entity through the public tool surface. Choose and record a fixed seed, ruleset, opening scenario and horizon; do not assume seed 1 profitability or generic reference profitability proves the entity works.

Work source-first. Form current findings before consulting any `agent-readiness*/`, `code-quality*/`, sales or environmental audit. Prior reports may preserve finding IDs and suggest probes, but they cannot establish current status. Use `lat locate` or direct reads if semantic search is unavailable. Do not run `bun test`, the full check chain, or a live model provider. Record the seed, ruleset, opening scenario and horizon for any evidence used. A minimal fixed-seed public-dispatcher probe is optional only with explicit operator authorization; otherwise mark runtime behavior as not re-probed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.

Label every material claim **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. Source-derived arithmetic can prove an impossibility, but cannot prove that a dispatcher path succeeds.

## 3. Trace the entire end-to-end operational loop for this entity

Classify a stage as **fully functional** only when all applicable gates pass:

- **Exposed** — exactly one enterprise row and one enrollment tool with complete schemas.
- **Reachable** — an eligible parcel and the documented enrollment window make the enterprise available.
- **Executed** — `enrollLandEnterprise` writes one state-bound record with a unique id.
- **Effective** — `croppingAcresForLandEnterprise` actually removes acres from production, and the annual payment is state-derived.
- **Observable and recoverable** — duty deadlines, payment day and next enabling tool are disclosed; a duplicate enrollment rejects specifically.
- **Settled and durable** — one annual payment posts and survives the year boundary and NAV.
- **Repeatable and economical** — early exit claws back the published share once and a second season cannot re-enroll the same acres for a double payment.

For each stage record the public tool, handler, mutation, Night caller, observation, ledger effect, exact source symbol and evidence class. A helper or constant without a live caller is not an implemented entity.

Walk every one of these entity-specific stages and decide whether the described reality is actually present, reachable and consequential:

1. **Catalog identity** — the easement row in `LAND_ENTERPRISES` loads with its annual rate, duty day and term from state authority.
2. **Acres removed** — `croppingAcresForLandEnterprise` excludes enrolled acres from every planting and harvest path, not just from one report.
3. **Enrollment** — `enrollLandEnterprise` binds one parcel to one enterprise with a unique id; a second enrollment on the same acres fails cleanly.
4. **Payment** — the annual amount posts once on the documented day from persisted acres and rate, never a caller label.
5. **Exit and clawback** — `terminateLandEnterprise` restores acres and `EARLY_EXIT_CLAWBACK_SHARE` debits the published share once; a duty that merely emits a notice is a finding.

## 4. Verify reality against intent in the codebase

Re-derive reality from current code. Start at `TOOL_REGISTRY`, follow schemas and availability, then trace handler → engine mutation → Night payment → observation → ledger/scoring → invariants. Specifically verify:

- `src/farmbench/engine/land-enterprises.ts#LAND_ENTERPRISES`, `src/farmbench/engine/land-enterprises.ts#enrollLandEnterprise`, `src/farmbench/engine/land-enterprises.ts#croppingAcresForLandEnterprise` — that the enterprise and acre removal are live.
- `src/farmbench/engine/land-enterprises.ts#terminateLandEnterprise`, `src/farmbench/engine/land-enterprises.ts#EARLY_EXIT_CLAWBACK_SHARE`, `src/farmbench/engine/scoring.ts#computeNav` — that clawback and NAV agree.

## 5. Scope guardrails

Keep scope focused on this one land enterprise and the systems that make it work. Do not audit unrelated leases or programs except where stacking directly depends on them. Hired labour and contractors are capacity inputs, not management simulations. If a duty is notice-only, finding and documenting that gap is the point of the audit.

## 6. Deliverables

Use one overall verdict: **Fully functional**, **Partially functional**, **Not functional**, or **Not verifiable**. Give separate technical-support and economic results. A source-only audit may establish a defect or an impossibility, but must not claim runtime success.

Write results to `prompt_results/entity-readiness/land/conservation-easement/` under `prompt_results/`, never to an earlier audit folder. Include a `README.md` index, one document per section-3 stage, `findings-and-fixes.md`, and `verification.md`. Each stage needs an evidence matrix and the complete trace above. Rank findings as Critical, High, Medium or Low with an exact file/symbol fix and a proposed positive and negative regression scenario per finding. Do not modify source, tests, catalogs, configuration or `lat.md/` during the audit.

## Current implementation notes (post-remediation)

- Re-derived from current source; dated audit IDs are cross-checked against today's `src/` and not re-reported as open.
- New: `src/farmbench/engine/soil.ts#coverFractionForField` and `#nitrateLeachingKgHa` are current conservation-effect authorities.
- Changed files: `src/farmbench/engine/water-rights.ts`, `src/farmbench/engine/soil.ts`, `src/farmbench/engine/crop-zones.ts`, `src/farmbench/engine/agronomy.ts`, `src/farmbench/engine/scoring.ts#computeNav`, `src/farmbench/tools/registry/water.ts`, `src/farmbench/tools/registry/observability.ts`, `src/farmbench/tools/registry/leases.ts`.
- Resolved in audit: formerly dead land-rights/crop-share/lease helpers now have production callers; lease notice/renewal/renegotiation is live; field and auction reads publish soil class and parcel features; capital gain is a bounded revaluation; financed purchase enforces the LTV minimum down payment; zoned stands reach NAV and quality.
- Verified present: `LAND_ENTERPRISES.conservation_easement` pricing and duty day, duplicate/acre guards, unique id, one ledger posting per enrollment, the 20% clawback (`EARLY_EXIT_CLAWBACK_SHARE`) and expiry freeing the field are live in `src/farmbench/engine/land-enterprises.ts`; `src/farmbench/engine/events.ts` calls `advanceLandEnterpriseNight`.
- Remaining caveat: CE-01 (Critical) enroll/terminate/re-enroll mints 80% of the annual payment per cycle; CE-02 (High) the enrollment payment is credited to cash and also counted in NAV via `landEnterpriseNavBucket`; CE-03 (Medium) `paymentDueDay` is never honoured because the payment is prorated at enrollment; CE-04 (Medium) enrollment does not refuse a field with a standing crop; CE-05 economics not evidenced.
- Preserve the stages and deliverables above unchanged; use these citations when re-auditing current behavior.
