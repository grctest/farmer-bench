# Findings and fixes — structure-land-sale farmer

**Evidence legend.** `[SV]` = source-verified by direct read of the cited file/symbol and its live-caller chain. `[RP]` = fixed-seed `--seed 1` dispatcher probe — **not executed** in this audit. No live model provider was invoked.

**Verification boundary.** `bun` is not on PATH and `node_modules/.bin` plus several CLI modules return injected `Input/output error` in this environment, so no runtime season probe was run. Every finding is backed by a file/symbol pair plus its live-caller chain; no probe result is claimed.

## F-01 — MEDIUM: observation advertises the wrong structure tool
`observe-views.ts:1142` sets `enablingTool:'get_structure_status'`, but the sale tool is `sell_structure` (`structures.ts:135`, registered at `registry.ts:134`). **Fix:** advertise the sale action.

## F-02 — LOW: structure NAV sub-buckets lack explicit realization tools
`collectRawSums` adds infrastructure and manure-facility values into `structures` (`scoring.ts:557-565`) while `sell_structure` (`structures.ts:135`) covers named structures only. **Fix:** document or add disposal routes for those sub-buckets.

## F-03 — INFO: no runtime probe executed
`[RP]` Not run; see Verification boundary. All other findings `[SV]`.

## Verified working (not findings)
`sell_structure` exists and settles; `sell_land` exposed and engine-quoted; growing-crop block explicit; gain/costs live and posted; caller prices ignored; parcel/fields removed.
