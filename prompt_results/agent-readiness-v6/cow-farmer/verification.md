# Verification — cow farmer

**Audit date:** 2026-11-28. **Method:** source-first re-derivation from current `src/farmbench/**`, current non-test `lat.md/*.md`, `README.md` and `CHANGELOG.md`. Prior audit folders consulted only after current findings were formed.

## Evidence classes used
- **source-verified** — read directly from current source with symbol/line cited.
- **committed-artifact** — dated published reference (`README.md`, `docs/reference/scripted-year-baseline.json`).
- **runtime-probed** — none (no operator authorization).
- **historical** — prior reports, leads only.

## Recorded settings
Seed 1 (published reference seeds 1–3), `standard` ruleset with `realism_v1 --livestock-detail cohort|individual` opt-in, livestock-enabled opening state, 365-day horizon.

## Verified this run
- `TOOL_REGISTRY` → provider schemas → `availableToolsForState` → `invokeTool` → handler → engine → Night → observation → ledger/scoring → invariants for dairy, reproduction, ration, manure and sale seams.
- Live callers: `engine/dairy-operations.ts#dailyMilkKg/#dairyTankTick/#shouldDryOff/#milkComponentPricing`; `engine/livestock-breeding.ts#advanceGestation`; `engine/advanced-reproduction.ts#advanceReproductionNight`; `engine/herd-health-programme.ts#runHealthDiagnostic`; `engine/manure-storage.ts#advanceManureStorageNight`.
- State-derived authority: `livestock-ration.ts#evaluateRation`, `livestock-reserves.ts#reserveCoverageDays/#dailyMortality`, `livestock-growth.ts#weightAtAgeKg`, `market-sale-paths.ts#settledLotPriceCents`, `livestock-value.ts#removeHeadAndValue`, `livestock-sale-gate.ts#livestockSaleGate`.
- COW-02 resolved (profit-lever naming) and COW-04 disclosure half resolved (`manure-management.ts:213,355`). COW-01/03/04 remain.

## Not run
No `bun test`, no full check chain, no live model, no dispatcher run. No runtime-probed claims. Source arithmetic cannot prove a dispatcher path succeeds.

## Scope guardrails honoured
No audit of poultry/apiary/greenhouse or crop-sale tech trees except as feed/housing inputs; home life and succession excluded; owner fatigue treated only as labour capacity.
