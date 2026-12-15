# Prompt: the storage-to-drying-to-sale-grade seam (three-entity interaction) (FarmBench individual-entity audit)

You are auditing FarmBench for agentic readiness under **one narrow seam: a wet harvested lot enters a bin, aeration and drying rewrite its moisture and grade, and every sale outlet must read that same persisted truth**. No single-entity prompt can prove that a heating or wet lot cannot be relabelled at one outlet.

## 1. Read the design docs first, and only these

Read all non-test Markdown files directly under `lat.md/` (exclude `lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and `CHANGELOG.md`. Treat `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md` and `lat.md/tools.md` as the current implementation map (`lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md` and `lat.md/navigation.md` are absent from this checkout); do not read `plans/` or `deferred/` to establish current status.

Focus especially on:

- `lat.md/crops.md#Crop quality and rotation memory` — stored quality and grade rewrite.
- `lat.md/marketing-channels.md#Elevator and freight` — settlement ticket and grade discount.
- `lat.md/crops.md#Yield and harvest` — harvest moisture and drydown.
- `lat.md/invariants.md` — inventory single-writer rules.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders and the public tool surface are supposed to work, and what a complete audit of this one seam is supposed to prove.

## 2. Adopt the persona

Adopt the perspective of an AI agent auditing one narrow FarmBench seam through the public tool surface. Choose and record a fixed seed, ruleset, opening scenario and horizon; do not assume seed 1 profitability or generic reference profitability proves the seam works.

Work source-first. Form current findings before consulting any `agent-readiness*/`, `code-quality*/`, sales or environmental audit. Prior reports may preserve finding IDs and suggest probes, but they cannot establish current status. Use `lat locate` or direct reads if semantic search is unavailable. Do not run `bun test`, the full check chain, or a live model provider. Record the seed, ruleset, opening scenario and horizon for any evidence used. A minimal fixed-seed public-dispatcher probe is optional only with explicit operator authorization; otherwise mark runtime behavior as not re-probed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.

Label every material claim **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. Source-derived arithmetic can prove an impossibility, but cannot prove that a dispatcher path succeeds.

## 3. Trace the entire end-to-end operational loop for this seam

Classify a stage as **fully functional** only when all applicable gates pass:

- **Exposed** — bin, aerate, dry and sell actions are provider-visible with complete schemas.
- **Reachable** — a wet lot, bin capacity and dryer fuel let the agent complete the path.
- **Executed** — each action writes one state-bound lot change through a work order where required.
- **Effective** — `dryGrainLot` and `effectiveGradeForLot` rewrite moisture and grade from persisted state, never a caller label.
- **Observable and recoverable** — storage risk, moisture and next enabling tool are disclosed; a heating lot is gated at every outlet.
- **Settled and durable** — quality decay and drying cost survive the tick and year boundary and reconcile with NAV.
- **Repeatable and economical** — mixing a wet lot with a dry one spreads moisture once and a second dry pass cannot double-charge.

For each stage record the public tool, handler, mutation, Night caller, observation, ledger effect, exact source symbol and evidence class. A helper without a live caller is not an implemented seam.

Walk every one of these seam-specific stages and decide whether the described reality is actually present, reachable and consequential:

1. **Bin truth** — `binMixingDecision` derives spread moisture from the resident lots and the incoming lot, not a caller-supplied moisture.
2. **Storage decay** — `advanceStoredCropQuality` changes grade and temperature on the documented Night cadence.
3. **Drying authority** — `dryGrainLot` charges dryer fuel and time once and writes a bounded moisture reduction.
4. **Single grade gate** — `effectiveGradeForLot` is the one grade every outlet consumes; a `sample` lot cannot settle at a better price through a caller label.
5. **Settlement** — `buildSettlementTicket` prices the persisted grade and moisture once, and NAV counts the lot once.

## 4. Verify reality against intent in the codebase

Re-derive reality from current code. Start at `TOOL_REGISTRY`, follow schemas and availability, then trace handler → engine mutation → Night quality pass → observation → sale settlement → invariants. Specifically verify:

- `src/farmbench/engine/drying.ts#dryGrainLot`, `src/farmbench/engine/drying.ts#effectiveGradeForLot`, `src/farmbench/engine/storage-logistics.ts#binMixingDecision` — that storage and drying share one persisted truth.
- `src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality`, `src/farmbench/engine/elevator.ts#buildSettlementTicket`, `src/farmbench/engine/scoring.ts#computeNav` — that decay, ticket and NAV agree.

## 5. Scope guardrails

Keep scope focused on this seam and the lots it governs. Do not audit unrelated postharvest lines except where grade directly depends on them. Hired labour and contractors are capacity inputs, not management simulations. If a readout is advisory-only, finding and documenting that gap is the point of the audit.

## 6. Deliverables

Use one overall verdict: **Fully functional**, **Partially functional**, **Not functional**, or **Not verifiable**. Give separate technical-support and economic results. A source-only audit may establish a defect or an impossibility, but must not claim runtime success.

Write results to `prompt_results/entity-readiness/seams/storage-drying-sale-grade-single-gate/` under `prompt_results/`, never to an earlier audit folder. Include a `README.md` index, one document per section-3 stage, `findings-and-fixes.md`, and `verification.md`. Each stage needs an evidence matrix and the complete trace above. Rank findings as Critical, High, Medium or Low with an exact file/symbol fix and a proposed positive and negative regression scenario per finding. Do not modify source, tests, catalogs, configuration or `lat.md/` during the audit.

## Current implementation notes (post-remediation)

New/renamed symbols: `src/farmbench/engine/lender.ts#recordWarehouseReceipt`, `src/farmbench/engine/lender.ts#warehouseReceiptKey`, `src/farmbench/engine/crop-quality.ts#publishedTestWeightBandForCrop`, `src/farmbench/engine/postharvest.ts#postharvestProduceGrade`.
Changed files: `src/farmbench/engine/market-system.ts`, `src/farmbench/engine/insurance-engine.ts`, `src/farmbench/engine/lender.ts`, `src/farmbench/engine/credit.ts`, `src/farmbench/engine/events.ts`, `src/farmbench/engine/strip-trials.ts`, `src/farmbench/engine/crop-zones.ts`.
Resolved in current source (do not re-report as open):
- `recordWarehouseReceipt`/`warehouseReceiptKey` stamp a single gate-bound receipt.
- `binMixingDecision` derives spread from lots, `dryGrainLot` charges once, and `advanceStoredCropQuality` regrades at Night.
- `publishedTestWeightBandForCrop` is the catalog-derived test-weight authority used by `harvestGradeForCrop`.
Remaining caveats: F1 (`settle_specialty_contract` bypasses the shared sale-grade gate and the hold/quarantine gate) was still High/OPEN, and F2 (already-paid drying fee credited at the elevator outlet only) was still open in the matching audit; re-verify. No runtime probe was performed.
