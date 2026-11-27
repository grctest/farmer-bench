# Findings and fixes — deadstock-versus-cull farmer

**Evidence legend.** `[SV]` = source-verified by direct read of the cited file/symbol and its live-caller chain. `[RP]` = fixed-seed `--seed 1` dispatcher probe — **not executed** in this audit. No live model provider was invoked.

**Verification boundary.** `bun` is not on PATH and `node_modules/.bin` plus several CLI modules return injected `Input/output error` in this environment, so no runtime season probe was run. Every finding is backed by a file/symbol pair plus its live-caller chain; no probe result is claimed.

## F-01 — MEDIUM: two rejection codes for the same deadstock condition
`livestockSaleGate` emits `DEADSTOCK_NOT_SALEABLE` (`src/farmbench/engine/livestock-sale-gate.ts:380-397`) while `sellLivestock`'s direct guard emits `DEADSTOCK_REJECTION_CODE` with a `domainCode` alias (`src/farmbench/tools/livestock/registry-livestock.ts:2268-2289`, also `:2102`). **Fix:** standardize on one canonical code and keep the alias only in `data`.

## F-02 — LOW: disposal observation names the wrong tool
`observe-views.ts:900` advertises `enablingTool:'manage_livestock'`; the registered disposal writer is `husbandry_task task:'dispose'` (`src/farmbench/tools/registry/animal-care.ts:301,584-595`). **Fix:** advertise the registered tool/action.

## F-03 — LOW: transport mortality echoed but not removed from live head
`registry-livestock.ts:2421` echoes `transportMortalityHead`; `:2364-2371` removes only sold head, so a poor cull haul can leave dead animals as live inventory. **Fix:** deduct mortality in the same write and route to the disposal path.

## Verified working (not findings)
`deadStockDeadlineHours`/`deadStockCompliance` have live enforcement callers (fines, health loss, nightly compounding, observation); deadstock is rejected before cash; caller prices are ignored; cull sale posts cash/herd value/reputation.

## Runtime status
`[RP]` No probe executed; see Verification boundary. All findings `[SV]`.
