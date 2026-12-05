# 50 verification — manual, runtime NOT re-probed

No bash/tests/lint/`lat check`/providers run. Seed `--seed 1` / single ruleset / 365-day horizon recorded only (`README.md:13` committed-artifact). Claims source-verified unless labelled otherwise.

## Chain traced
`TOOL_REGISTRY` (`registry.ts:584`, dup throw `:645`) → `providerVisibleTools:771`/`exportToolSchemas:837` → `availableToolsForState:745` → `normalizeToolArgKeys` (`registry-types.ts:358`) → `validateToolArgs` (`tool-validation.ts:106`) → `invokeTool` (`dispatcher.ts:967,1362`) → `animal-care.ts` entries / `livestock.ts#livestockToolEntries:82` / housing / workforce / markets → engines (`livestock-welfare.ts`, `care.ts`, `housing.ts`, `housing-grazing.ts`, `livestock-husbandry.ts`, `routine-husbandry.ts`, `livestock-processing.ts`, `livestock-sale-gate.ts:405`) → Night (`livestock-tick.ts#advanceHerdForTick:717`, `species-husbandry.ts:693` neglect) → `buildObservation` (`observe.ts:2965`) + `herdDecisionProjection` (`observe-alerts.ts:3053`) → `postLedgerEntry` (`ledger.ts:147`) → receivables/scheduled pickups → `computeNav` (`scoring.ts:782`) → `assertStateInvariants` (`invariants.ts:118`).

## Symbol/caller checks (grep)
Live: `welfareBand/welfarePremiumMultiplier/herdWelfare/farmWelfare/farmMeetsWelfareStandard/transportWelfare` (welfare, observation, sales, depth, markets, certifications); `CARE_TASK_SPECS/careDutyCoverage/herdIsNeg ..., creditCareReserves` (animal-care, workforce, foundation); `dystociaAtCalving` (tick:960), `dystociaRisk` (ration:609 → tools/husbandry), `shearingYield/shearReliefActive` (husbandry+tick+care), `applyRoutineProcedure` (husbandry tools); housing/stocking symbols (tick:1276+); `processorDeliveryAcceptance/processorTransportSettlement/processorPickupFromSale/auctionSale/sellLivestockProduct/settledLotPriceCents` (depth/markets/sales). Absent: `PROCESSOR_WELFARE_MINIMUM` (WP-03 resolved). Divergent: transport/premium legs per outlet (WP50-01/02).

## Docs read (selective)
`lat.md/livestock-systems.md` (Welfare/Housing/Movement/Procedures), `tool-plumbing.md`, `finance.md`, `README.md`, `CHANGELOG.md`. Prompt-named `agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`, `navigation.md` absent under `lat.md/` (glob) — drift, not evidence. `lat_locate` sampled queries returned no matches; direct reads used.

## Gates
Exposed ✓ Reachable ✓ Executed ✓ Effective ~ (WP50-01/02/03) Observable ✓ Settled ✓ Repeatable ✓ Economical not verifiable.
Overall **Partially functional**; technical **partially supported**; economic **not demonstrated**. No runtime success claimed.
