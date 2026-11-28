# Verification — cut-flower farmer audit (current-source re-run, 2026-11-28)

Audit control: seed **1** (recorded, not executed); ruleset `standard`; opening scenario `standard`; horizon 365 days / 1460 ticks.

## What was done

- Direct reads of `lat.md/*.md` (non-test, incl. `flowers.md`, `agent-readiness.md`, `remediation-state.md`, `v6-remediation.md`, `tool-catalog.md`), root `README.md` and `CHANGELOG.md` — **source-verified / committed-artifact**.
- Direct reads and symbol searches of current `src/farmbench/` for every symbol named in prompt sections 3-4: `TOOL_REGISTRY`, `TOOL_ARG_KEYS_BY_NAME`, `dispatcher.ts#invokeTool`, `flower-contract.ts`, `flower-quality.ts`, `crop-completion.ts#applyFlowerHarvestCompletion`, `crop-zones.ts#floweringHeatGroup`, `timing-curves.ts#FLOWERING_HEAT_RULES`, `transplants.ts#TRANSPLANT_CROPS`, `market-channels.ts#sell_direct`, `buyer-standing.ts#buyerStandingBlock`, `storage.ts#holdFlowers`, `value-added-processing.ts`, `scoring.ts`, `invariants-extra.ts` — **source-verified**.
- Catalog JSON reads (`crops/cut_flowers.json`, `crops/sunflower_flowers.json`, `markets/markets.json`, `grain-handling.json`, `products/seed.json`) — **committed-artifact**.
- Recent commit diffs (`d65e9624`, `b22a8a34`) checked for flower/VA changes — **committed-artifact**.

## What was NOT done

- No `bun test`, full check chain, CLI command or scripted driver run.
- No fixed-seed public-dispatcher probe (no explicit operator authorization) — runtime behavior is **not runtime-probed**. No claim of runtime success is made anywhere in this folder.
- No live model provider invoked.
- No source, test, config, catalog, `lat.md/`, prompt, golden or reference artifact modified.

## Evidence-class legend

- **source-verified** — claim read directly from current `src/` or `lat.md/` on 2026-11-28.
- **committed-artifact** — claim read from a checked-in catalog/CHANGELOG/reference artifact (dated evidence, not proof of today's runtime behavior).
- **runtime-probed** — reserved; not used in this audit (no probe authorized).
- **historical** — prior audit/report content, used only as a lead.

## Finding-status changes versus prior (2026-11-27) audit

| Prior finding | Status now | Evidence |
|---|---|---|
| AUD-03 sell_direct ignores standing block | **FIXED** — `buyerStandingBlock` called at `market-channels.ts:359` | source-verified |
| HI-04 flowers absent from `TRANSPLANT_CROPS` | **FIXED** — both flower ids present | source-verified |
| Prompt premise "no flower enterprise" | **superseded** — enterprise implemented | source-verified / committed-artifact |
| AUD-02 floweringHeatGroup no flower branch | still open | source-verified |
| FF-04 cooler/holding invariant absent | still open | source-verified |
| FF-05 no flower NAV bucket | still open | source-verified |
| FF-03 (new) no `flower_cull` channel | open | source-verified |

Validation: `lat check` was not run because this audit made no `lat.md/` changes; no project files outside the eight assigned `prompt_results/agent-readiness-v6/` folders were modified.
