# Verification — minimum-input flower farmer audit (current-source re-run, 2026-11-28)

Audit control: seed **1** (recorded, not executed); ruleset `standard`; opening scenario `standard`; horizon 365 days / 1460 ticks.

## Done

Direct reads of prompt-designated `lat.md/*.md` and root `README.md`/`CHANGELOG.md` (**source-verified** / **committed-artifact**); symbol searches of current `src/` for every symbol in prompt section 4 including `inputsToolEntries`, `placeInputOrder`, `seedRateSeedsPerAcre`, `createPlantingWorkOrder`, `applyCropWorkOrderCompletion`, `TRANSPLANT_CROPS`, `crop-completion.ts#applyFlowerHarvestCompletion`, `flower-quality.ts#advanceFlowerQuality`, `storage.ts#holdFlowers`, `market-channels.ts#sell_direct`, `buyer-standing.ts#buyerStandingBlock`, `settledLotPriceCents`, `scoring.ts`, `invariants-extra.ts` — all **source-verified**. Catalog JSON reads for seed SKUs and channels — **committed-artifact**.

## Not done

No `bun test`, check chain, CLI/scripted driver, fixed-seed dispatcher probe (no authorization), or live provider. Runtime claims **not runtime-probed**; no runtime success asserted. No files outside the eight assigned folders modified.

## Evidence-class legend

**source-verified** = read from current `src/`/`lat.md/` on 2026-11-28; **committed-artifact** = checked-in catalog/CHANGELOG (dated); **runtime-probed** = unused (no probe); **historical** = prior report used as a lead only.

## Finding-status changes versus prior audit

| Prior finding | Status now | Evidence |
|---|---|---|
| AUD-03 sell_direct ignores standing block | **FIXED** — `buyerStandingBlock` at `market-channels.ts:359` | source-verified |
| HI-04 flowers absent from `TRANSPLANT_CROPS` | **FIXED** | source-verified |
| Prompt premise "no flower enterprise" | **superseded** | source-verified / committed-artifact |
| AUD-02 flowering heat no flower branch | still open | source-verified |
| MI-04 no per-cut hand-labour charge | still open | source-verified |
| MI-05 no explicit no-cooler mode | still open | source-verified |
| MI-06 no cull outlet (new) | open | source-verified |

`lat check` not run: no `lat.md/` changes made by this audit.
