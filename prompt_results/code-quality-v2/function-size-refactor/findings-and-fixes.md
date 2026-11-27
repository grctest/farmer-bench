# Findings and fixes — function-size refactor (analysis only)

Severity-ranked from a fresh AST measurement of current source on 2026-11-27. Every fix is a text-only proposal for a later, separately authorized pass; no source, test, config, `lat.md/`, README, golden fixture or reference artifact was edited.

| ID | Severity | Finding |
|---|---|---|
| F-01 | **Critical (gate)** | 12 functions exceed the 800-line cap; `bun run function-size` / `bun run check` would fail. Largest: `crop-completion.ts#applyHarvestCompletion` 1193. |
| F-02 | High | `tools/registry/machinery.ts` `hire_contractor` invoke is a 1039-line anonymous closure; no named extraction exists. |
| F-03 | High | `tools/registry-work-order-activation.ts#activateOperationWorkOrder` is 1022 lines with ten ordered early returns. |
| F-04 | High | `engine/crop-completion.ts#applyHarvestCompletion` contains an order-sensitive `stones.damage` draw (:2448) and three ordered ledger postings (:2462/:2494/:2515). |
| F-05 | Medium | `engine/bees.ts#createApiarySystem` (859) holds three apiary draws (:958/:1027/:1394); naive extraction breaks seed identity. |
| F-06 | Medium | `engine/agronomy.ts#createAgronomySystem` (885/877) and `engine/livestock-tick.ts#advanceHerdForTick` (878/828) need factory/inner-run seam splits. |
| F-07 | Medium | Sales / planting / collect handlers (950, 846, 807) remain large; existing action-table seams can be reused. |
| F-08 | Low | No direct test references `applyHarvestCompletion` or `invokeToolCore`; extracted branches need spec-backed tests. |
| F-09 | Info | Prompt-named anchors are small (`runTick` 27, `endPhase` 57, `scoreFarmRun` 43, `invokeTool` 23); do not refactor them. |

## F-01 — Critical (gate) — 12 violations

**Evidence.** `scripts/check-function-length.ts:5` `MAX_FUNCTION_LINES = 800`, `:6`/`:9` empty maps, `:27-29` measures `end - start + 1`. Faithful TypeScript 6.0.3 AST reimplementation over 616 files reports the list in [step-1-identify-oversized-functions.md](step-1-identify-oversized-functions.md): 1193, 1039, 1022, 950, 885, 878, 877, 859, 846, 846, 828, 807. Since `package.json#scripts.check` chains `function-size`, the aggregate gate is red. Canonical `bun run function-size` not executed (`bun` missing) — static result only.

**Fix.** Apply F-02…F-07 in the order listed, then re-run `bun run function-size` and `bun run check`. Do not add exceptions or raise the cap.

## F-02 / F-03 — High — large tool handlers

**Evidence.** `tools/registry/machinery.ts:2012` anonymous `hire_contractor` invoke (1039) with no-service refusal at :2017-2023; `tools/registry-work-order-activation.ts:129` `activateOperationWorkOrder` (1022) with early returns at :158, :169, :172, :175, :184, :189, :202, :231, :253, :261. The latter's `@lat:` at :127 points to `tool-plumbing#Work-order variants`.

**Fix.** Named helpers as in [step-3-extract-helpers.md](step-3-extract-helpers.md): service/capacity/effect split for `hire_contractor`; `preflightActivation` + `commitActivation` for activation. Preserve early-return codes, payloads and order; keep the backlink on the exported function.

## F-04 — High — crop completion draw and postings

**Evidence.** `engine/crop-completion.ts:2448` `uniform(seed ?? 'farmbench', 'stones.damage', completedClock.day, …)`; `postLedgerEntry` at :2462, :2494, :2515; conditional spreads at :1745 and :2318. `lat.md/design-decisions.md#Hash order` makes posting order and key presence hash-relevant.

**Fix.** Extract `deriveHarvestOutcome`, `applyHarvestFieldChanges` and `postHarvestLedger`; keep the draw at its current point and the three postings in order. Add fixed-seed tests (F-08).

## F-05 — Medium — apiary draws

**Evidence.** `engine/bees.ts:958`, `:1027`, `:1394` — three `uniform(seed, 'apiary', completedClock.day, rngPhaseCoordinate(...))` calls inside `createApiarySystem` (849, 859 lines) and its inner `run` (860, 846 lines).

**Fix.** Extract `advanceOneColony(entry, deps, acc)` carrying all three draws in place; do not hoist draws or change `apiary.filter` survivor order. Verify with `--seed 1` queen/drift/winter and terminal-hash assertions.

## F-06 / F-07 — Medium — remaining offenders

**Evidence.** `engine/agronomy.ts` 885/877, `engine/livestock-tick.ts` 878/828, `tools/livestock/registry-livestock-sales.ts#sellLivestockProduct` 950, `tools/registry-work-order-planting.ts#createPlantingWorkOrder` 846, `tools/livestock/registry-livestock.ts#collectLivestock` 807.

**Fix.** Factory/inner-run seam for system modules; ordered action tables for sales and planting (mirroring existing outside switches at sales :76-105/:980-997/:997-1026); group split with shared accumulator for `collectLivestock`.

## F-08 — Low — test gaps

**Evidence.** `grep -rl` over `tests/` found no direct reference to `applyHarvestCompletion` or `invokeToolCore`; `activateOperationWorkOrder`, `sellLivestockProduct` and bee systems do have suite references.

**Fix.** Add spec-backed tests per [step-5-cover-the-helpers.md](step-5-cover-the-helpers.md), with exactly one `// @lat:` per spec leaf and `require-code-mention: true` intact.

## F-09 — Info — do-not-refactor anchors

**Evidence.** `runTick` 27, `endPhase` 57, `scoreFarmRun` 43, `invokeTool` 23, `createStandardSystems` 56. They own canonical order and dual-basis scoring (`design-decisions#Comparability contracts`, `#Gameability resistance`).

**Fix.** None. `invokeToolCore` (663) is the only dispatcher function near the cap; treat it as follow-on work.

## Blockers

- **B-01:** `bun` missing → `bun run function-size`, `bun run check`, golden and reference-year checks not executed. No runtime probe is claimed.
- **B-02:** `lat check` passed via the local CLI; the dedicated `lat_check` tool reported an undifferentiated failure. No graph file was edited.
