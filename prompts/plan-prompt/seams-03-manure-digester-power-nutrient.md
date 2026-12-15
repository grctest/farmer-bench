# Prompt: the manure-to-digester-to-power-to-nutrient seam (four-entity interaction) (FarmBench individual-entity audit)

You are auditing FarmBench for agentic readiness under **one narrow seam: herd feedstock becomes a digester, the digester produces one flat biogas cash payment and a digestate lot, the digestate is applied through the real soil nutrient path, and the power-export asset is governed by the same lien gate**. The existing two seams cover corn-to-soy rotation and pivot-to-field; neither can prove this four-domain chain.

## 1. Read the design docs first, and only these

Read all non-test Markdown files directly under `lat.md/` (exclude `lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and `CHANGELOG.md`. Treat `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md` and `lat.md/tools.md` as the current implementation map (`lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md` and `lat.md/navigation.md` are absent from this checkout); do not read `plans/` or `deferred/` to establish current status.

Focus especially on:

- `lat.md/enterprise-economics.md#Ancillary income` — digester revenue, digestate and ancillary caps.
- `lat.md/enterprise-economics.md#Final energy settlement guards` — metered export and lien gate.
- `lat.md/crops.md#Nutrients and fertilizer` — the single soil nutrient writer.
- `lat.md/environmental-systems.md#Manure storage and valorization` — feedstock and waste duties.
- `lat.md/scoring.md` — NAV buckets for energy, inventory and manure.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders and the public tool surface are supposed to work, and what a complete audit of this one seam is supposed to prove.

## 2. Adopt the persona

Adopt the perspective of an AI agent auditing one narrow FarmBench seam through the public tool surface. Choose and record a fixed seed, ruleset, opening scenario and horizon; do not assume seed 1 profitability or generic reference profitability proves the seam works.

Work source-first. Form current findings before consulting any `agent-readiness*/`, `code-quality*/`, sales or environmental audit. Prior reports may preserve finding IDs and suggest probes, but they cannot establish current status. Use `lat locate` or direct reads if semantic search is unavailable. Do not run `bun test`, the full check chain, or a live model provider. Record the seed, ruleset, opening scenario and horizon for any evidence used. A minimal fixed-seed public-dispatcher probe is optional only with explicit operator authorization; otherwise mark runtime behavior as not re-probed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.

Label every material claim **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. Source-derived arithmetic can prove an impossibility, but cannot prove that a dispatcher path succeeds.

## 3. Trace the entire end-to-end operational loop for this seam

Classify a stage as **fully functional** only when all applicable gates pass:

- **Exposed** — exactly one registry entry; correct phase and domain; provider-visible; exported schema admits every action, argument, alias and required alternative; no placeholder or shadow registration.
- **Reachable** — `availableToolsForState`, active-domain and opening-state prerequisites, phase locks, capacity, inventory, cash, certifications and enabling tools let a correct agent arrive without hidden state or caller-forged values.
- **Executed** — dispatcher validation, normalization and idempotency route to the real handler; synchronous actions mutate state; work orders bind qualified resources or queue with an actionable activation path; scheduler and Night systems actually run.
- **Effective** — the intended production, quality, risk, compliance or economic variable changes; dependent reads and settlement consume persisted truth rather than caller labels; every sale outlet enforces the same gates.
- **Observable and recoverable** — observations, status tools, alerts, deadlines and opportunities disclose state, prerequisites and the next enabling tool; rejection codes are specific and non-destructive; retry and recovery paths work.
- **Settled and durable** — cash, receivables, inventory and NAV post once; invariants and snapshots survive the next tick, phase and year boundary; scoring includes the relevant assets and liabilities.
- **Repeatable and economical** — a second cycle or equivalent season path works, guard paths fail safely, and a fixed-seed 365-day run reaches terminal state without harness faults. Report technical support and economic viability separately.

For each stage record the public tool or action and exact schema, registration and availability predicate, handler, engine mutation, scheduler or Night caller, persisted state and invariants, observation or alert, ledger/NAV settlement, exact source symbol, and evidence class. A helper, constant, state field or notice without a live caller is not an implemented loop.

Walk every one of these seam-specific stages and decide whether the described reality is actually present, reachable and consequential:

1. **Feedstock gate** — `buildDigester` refuses a herd below `DIGESTER_MIN_HEAD` and builds at most one digester with a unique id and capital posted once.
2. **Annual settlement** — `settleBiogasRevenue` pays the published flat annual amount once per year, mints a uniquely id'd digestate lot from recorded head count, and refuses a second settlement in the same year.
3. **Digestate as inventory** — the digestate lot carries a real quantity and value in inventory, reaches NAV once, and cannot be relabelled as a saleable grain lot.
4. **Nutrient hand-off** — `applyDigestate` consumes the lot and applies its N/P/K through the same `applyNutrients` writer as any other amendment, with no second credit and no caller-supplied nutrient value.
5. **Power and lien** — metered power export settles once at the state tariff and `lienSaleGuard` blocks that settlement while the energy site is pledged, returning the release enabling tool.
6. **Recovery and year boundary** — a failed stage leaves no stranded cash, lot or nutrient credit, and the whole chain repeats once in a second year without double counting.

## 4. Verify reality against intent in the codebase

Re-derive reality from current code. Start at `TOOL_REGISTRY`, follow `providerVisibleTools`/`exportToolSchemas`, `availableToolsForState`, `validateToolArgs`/`normalizeToolArgKeys`, and `invokeTool`, then trace handler to engine mutation to scheduler/Night to observation to ledger/scoring to invariants. Search for callers of every named helper. Specifically verify:

- `src/farmbench/engine/diversified-enterprises.ts#buildDigester`, `src/farmbench/engine/diversified-enterprises.ts#settleBiogasRevenue`, `src/farmbench/engine/diversified-enterprises.ts#applyDigestate`, `src/farmbench/engine/diversified-enterprises.ts#digesterNavDeltaCents` — that the chain is live and single-writer.
- `src/farmbench/engine/soil.ts#applyNutrients`, `src/farmbench/engine/lender.ts#lienSaleGuard`, `src/farmbench/engine/scoring.ts#computeNav` — that the nutrient hand-off, sale gate and NAV agree on one persisted chain.

## 5. Scope guardrails

Keep scope focused on this one seam and the systems that make it work. Do not audit unrelated enterprises except where the seam directly depends on them. Hired labour and contractors are capacity inputs here, not management simulations. If a mechanic is documented but advisory-only or unwired, finding and documenting that gap is the point of the audit.

## 6. Deliverables

Use one overall verdict: **Fully functional**, **Partially functional**, **Not functional**, or **Not verifiable**. Give separate technical-support and economic results. A source-only audit may establish a defect or an impossibility, but must not claim runtime success.

Write results to `prompt_results/entity-readiness/seams/manure-digester-power-nutrient/` under `prompt_results/`, never to an earlier audit folder. Include a `README.md` index, one document per section-3 stage, `findings-and-fixes.md`, and `verification.md`. Each stage needs an evidence matrix and the complete trace above. Rank findings as Critical (core-loop blocker, state corruption, harness crash or money mint), High (advertised capability dead, materially misleading, economically exploitable or major compliance gap), Medium (partial mechanic, hidden state or material agent friction), or Low (localized schema/document/helper drift). Every finding needs an exact file/symbol fix and a proposed positive and negative regression scenario. Do not modify source, tests, catalogs, configuration or `lat.md/` during the audit.

## Current implementation notes (post-remediation)

New/renamed symbols: `src/farmbench/engine/diversified-enterprises.ts#DIGESTATE_HANDLING_COST_CENTS_PER_KG`, `src/farmbench/engine/waste-system.ts#pollutionRiderPremiumCents`, `src/farmbench/engine/events.ts#compoundLossFactor`.
Changed files: `src/farmbench/engine/market-system.ts`, `src/farmbench/engine/insurance-engine.ts`, `src/farmbench/engine/lender.ts`, `src/farmbench/engine/credit.ts`, `src/farmbench/engine/events.ts`, `src/farmbench/engine/strip-trials.ts`, `src/farmbench/engine/crop-zones.ts`.
Resolved in current source (do not re-report as open):
- Feedstock gate (`DIGESTER_MIN_HEAD`), single digester with one-time capital and `byproductSaleGate` blocking relabelling are live.
- Digestate handling cost is the exported `DIGESTATE_HANDLING_COST_CENTS_PER_KG` authority (`diversified-enterprises.ts:290`).
- Metered-export tools (`sell_power_export`/`settle_power_export`) apply the lien gate and ignore caller price/quantity.
Remaining caveats: F1 (retire + rebuild can settle twice in one year and duplicate the digestate lot id) and F2 (digestate credits nitrogen only and the kg/ha rate grows with field size) were still High/OPEN, with F3..F8 (no work order or winter/setback gates, gross-vs-net readout, wrong enabling tool, hardcoded lien release, missing funds check, horizon-ambiguous NAV delta) still open in the matching audit; re-verify. No runtime probe was performed.
