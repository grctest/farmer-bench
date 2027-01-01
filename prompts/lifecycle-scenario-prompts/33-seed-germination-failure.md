# Prompt: The seed-germination-failure farmer

You are auditing FarmBench for agentic readiness under **one narrow multi-week lifecycle: a seed lot fails germination or emerges poorly after planting, forcing the farmer to choose between replant, a different crop, a supplier claim and an adjusted season**. The purpose is to find out whether the seed-quality failure works end-to-end through the public tool surface — not whether the farm is profitable. Treat every documented guarantee as suspect until you have traced a live caller and an observable effect; a published helper with no caller, an advisory-only record, or a metric that cannot change a decision is a finding, not a passing result.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/crops.md#Planting timing and weather losses` — planting window, stand establishment and replant.
- `lat.md/crops.md#Crop development` — emergence, stand population and yield.
- `lat.md/crop-operations.md#Quality grading` — germination as a graded quality attribute.
- `lat.md/compliance-trade.md#Food safety` — germination limits for malting/specialty contracts.
- `lat.md/crop-operations.md#Interventions` — the field-work and replant actions.

From these documents first, understand how seed germination enters emergence/yield and which outlets reject low-germination lots.

## 2. Adopt the persona

Adopt the perspective of an AI agent farmer whose seed lot fails to germinate. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. Buy a seed lot, plant it, see a thin or failed stand, diagnose the cause, then decide on replant (same or different crop/variety), claim against the supplier or handle a low-germination harvest. Record the yield/cost and the following-year rotation consequence.

## 3. Trace the multi-week loop

Walk each stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real stand/yield/cost effect, not a notice-only result):

1. **Orientation** — do the seed guide, seed lot details and field status expose germination, planting rate and stand population?
2. **Germination in emergence** — does the planted seed's germination actually affect the emerged stand, not just a label?
3. **Stand measurement** — can the farmer see the emerged population/thin-stand reading and the replant trigger?
4. **Replant decision** — does `replant`/field replant respect the planting window, seed availability, cost and remaining yield potential?
5. **Crop/variety switch** — can the farmer switch variety/crop when the window is closing, and does it change the yield curve?
6. **Supplier claim** — is there a documented supplier-stand/quality route that prices the bad lot, and does it avoid double recovery?
7. **Harvest quality** — if the crop makes it to harvest, does low germination dock/reroute the lot (feed, malting eligibility)?
8. **Rotation/history** — does the failed stand write the right field history and affect next year's pest/rotation?
9. **Evidence** — does a fixed-seed germination-failure exercise show the stand loss and recovery path, or is seed quality cosmetic?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether seed germination is wired to emergence/yield and sale grades. Specifically verify:

- `src/farmbench/engine/varieties.ts#germinationFactor`
- `src/farmbench/engine/crop-completion.ts` — where seed germination enters emergence/stand
- `src/farmbench/engine/timing-curves.ts#replantTriggered`, `#replantFeasible`, `#replantFeasibleForDay`
- `src/farmbench/engine/crop-quality.ts#germinationDecayPctPer30Days`
- `src/farmbench/engine/market-sale-paths.ts` — low germination grade/dock routing
- `src/farmbench/engine/specialty-contracts.ts` — malting germination spec
- Confirm the stand/yield loss is derived from the seed lot's germination, not a constant, and that replant clears the failed stand cleanly.
- For every helper the docs name, find its live callers: a published function with no caller is a defect to record.

## 5. Scope guardrails

Keep scope focused on the seed-germination/stand failure and its replant/quality consequences. Do not audit unrelated seed varieties beyond what the failure touches. Do not weaken a germination or grade gate; report the gap instead. Expected thin stands and dockage are successful outcomes; a full stand from bad seed is a finding.

## 6. Deliverables

Create a new folder named `prompt_results/lifecycle-scenarios/seed-germination-failure/` under `prompt_results/`. Within it create markdown documents mapping each stage of the germination-failure loop, citing the `lat.md` docs and source files, and detailing **what works, what is broken or missing, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes. Every finding must cite either a file/symbol pair with its live-caller chain or a fixed-seed germination-failure exercise showing the observed result.
