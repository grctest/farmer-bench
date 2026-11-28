# Findings and fixes — function-size refactor (analysis only)

Severity-ranked from a fresh AST measurement of current source on 2026-11-28. Every fix is a text-only proposal for a later, separately authorized pass; no source, test, config, `lat.md/`, README, golden fixture or reference artifact was edited.

| ID | Severity | Status | Finding |
|---|---|---|---|
| F-01 | Critical (gate) | Open | 12 functions exceed 800 lines; largest 1,193. `function-size` / `check` would fail. |
| F-02 | High | Open | `registry/machinery.ts` `hire_contractor` invoke is a 1072-line anonymous closure. |
| F-03 | High | Open | `activateOperationWorkOrder` is 1022 lines with ten ordered early returns. |
| F-04 | High | Open | `applyHarvestCompletion` holds the `stones.damage` draw (`:2448`) and three ordered postings. |
| F-05 | Medium | Open | `createApiarySystem` (859/846) holds three apiary draws. |
| F-06 | Medium | Open | `agronomy.ts` (885/877) and `livestock-tick.ts` (878/828) need factory/inner-run splits. |
| F-07 | Medium | Open | Sales 950, planting 848, `collectLivestock` 807 remain large. |
| F-08 | Medium→Low | **Partially resolved** | New `crop-completion.test.ts` covers cover termination / posting order, but `applyHarvestCompletion` and `invokeToolCore` still have zero direct tests and the new file has no `@lat:`. |
| F-09 | Info | Open by design | Prompt-named anchors are small; do not refactor them. |

## Previously reported, now fixed

- **F-08 (partial)** — `tests/unit/engine/crop-completion.test.ts` now exists with four fixed-seed tests including stone-damage posting order. The "no test references crop completion behavior at all" part no longer reproduces; the direct `applyHarvestCompletion` symbol reference and backlink still do. [source-verified]

## F-01 — Critical (gate) — 12 violations

**Evidence [runtime-probed (reimplementation)].** `scripts/check-function-length.ts:5` `MAX_FUNCTION_LINES = 800`, empty maps; faithful AST scan over 618 files lists the 12 functions in [step-1-identify-oversized-functions.md](step-1-identify-oversized-functions.md). `lat.md/code-quality-improvements.md:50` confirms splits not applied [committed-artifact].

**Fix.** Apply F-02…F-07, then re-run `bun run function-size` and `bun run check`. Do not add exceptions or raise the cap.

## F-02 / F-03 / F-04 — High

**Evidence [source-verified].** `registry/machinery.ts:2024` anonymous invoke (1072); `registry-work-order-activation.ts:129` (1022) with early returns at `:158…:261`; `crop-completion.ts:1438` (1193) with draw at `:2448` and postings at `:2462/:2494/:2515`.

**Fix.** Named helpers per [step-3-extract-helpers.md](step-3-extract-helpers.md); preserve codes, payloads, draw point and posting order ([step-4-preserve-order-and-draws.md](step-4-preserve-order-and-draws.md)).

## F-05 / F-06 / F-07 — Medium

**Evidence [source-verified].** `bees.ts:958/1027/1394`; `agronomy.ts:775/781` (885/877); `livestock-tick.ts:663/692` (878/828); `registry-livestock-sales.ts:356` (950); `registry-work-order-planting.ts:494` (848); `registry-livestock.ts:842` (807).

**Fix.** Factory/inner-run seam splits and ordered action-table/group helpers; keep all draws and orders unchanged.

## F-08 — Medium→Low — test gaps

**Evidence [runtime-probed / source-verified].** `grep -rl` over `tests/` finds 0 references to `applyHarvestCompletion` or `invokeToolCore`; the new `crop-completion.test.ts` has 4 tests but 0 `@lat:` comments and no spec leaf.

**Fix.** Add spec-backed tests with one `@lat:` per leaf; pin the warn/posting branches. Do not touch golden fixtures.

## F-09 — Info — do-not-refactor anchors

**Evidence [runtime-probed].** `runTick` 27, `endPhase` 57, `scoreFarmRun` 43, `invokeTool` 23 lines. **Fix:** none.
