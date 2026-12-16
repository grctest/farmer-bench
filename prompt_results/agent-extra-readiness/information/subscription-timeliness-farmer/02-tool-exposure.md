# Stage 2 — Tool exposure

Question: is the subscribe action registered, routed and callable from a fixed-seed `--seed 1` run?

## What works

- `subscribe` is registered by `src/farmbench/tools/registry/info-economy.ts#infoEconomyToolEntries` at order 80, domain `observe`, phase `'*'` (source-verified).
- The dispatcher routes it through `src/farmbench/runner/dispatcher.ts#invokeTool`; the handler validates the catalog id (`UNKNOWN_ID` with the published list), refuses a caller-supplied `noiseMultiplier` (`VALIDATION_ERROR`: "subscription fidelity is catalog-owned, not caller-set"), refuses duplicates (`ALREADY_ACTIVE`), the catalog cap (`LIMIT_REACHED`), insufficient cash and owner-hour overflow (lines ~469–590).

## What is broken or missing

- Nothing at this stage.

## Evidence

- Source-verified: `info-economy.ts` lines 469–590.
