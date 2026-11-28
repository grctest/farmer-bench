# 03 — Night runner

## Question
Does `runNightAutomations` fire every rule in the documented order?

## Documented intent
`lat.md/scheduler.md#Standing night automations` / `#Capital automation`: ordered Night effects with real seams.

## Source-verified trace
`src/farmbench/engine/automation.ts#runNightAutomations:376-641` runs a fixed sequence: infra+succession (`:384-387`), drainage (`:388`), waste (`:389`), annual maintenance (`:390`), labour (`:391`), enabled-rule loop in `state.automation.rules` array order (`:395-582`), bound-asset loop (`:588-626`), protected-structure night (`:627-637`), power night (`:640`). `wornAssets` de-duplicates execution once per asset per Night (`:564-575`, `:590-619`). Its only live caller is `src/farmbench/engine/scheduler/index.ts:1858`.

## Verdict
**WORKS (source-verified).** Execution is deterministic and ordered; no dead published helper was found in this chain.

## Fix
None.

**Evidence:** source-verified (`automation.ts#runNightAutomations:376-641`, live caller `scheduler/index.ts:1856-1863`).
