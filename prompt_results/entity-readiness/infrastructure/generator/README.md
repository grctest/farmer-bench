# Entity readiness audit — generator (`generator` infrastructure asset, due day 100)

## Overall verdict

**Partially functional.** Technical support: **Partially functional** — registration, 100-day inspection, seeded Night failure, direct repair, field blocking, NAV write-down and a live condition-to-power bridge are source-verified; construct-work-order restoration, storm damage, the structured scheduler block, observation disclosure and the registration-to-power-capacity seam have gaps. Economic viability: **Not verifiable** by source alone; no fixed-seed 365-day dispatcher run was executed.

The audited question is whether ONE generator asset (distinct from the `generator_auto_transfer` automation purchase) is simulated end to end. Current source shows `register -> inspect -> Night-fail -> field block -> repair -> NAV`, and a bridge (`power-system.ts#generatorInfrastructureFactor`) by which a failed generator disables `generatorUsable`/`powerAvailable` during an outage. Registration itself does not create power capacity/fuel (F-G1).

## Persona and evidence basis

Fixed seed: `inspect_infrastructure_asset` requires `context.seed`; `runNightAutomations` supplies a seed (`automation.ts`, default `'farmbench'`). Ruleset: `standard`. Opening scenario: canonical opening has a power seam only if a `generator_auto_transfer` automation asset is installed; the agent registers a separate `generator` infrastructure asset. Horizon: 365 days / four phases. **No dispatcher probe, `bun test`, live provider or check chain was run** (no authorization). Current claims are **source-verified**; prior packs **historical/committed-artifact**; nothing **runtime-probed**.

- Due day 100: `infrastructure-service.ts#infrastructureDueDay` (`case 'generator': return 100`).
- Fuel burn: `GENERATOR_BURN_L_PER_KW_NIGHT = 0.05` (`power-system.ts` line 81), `generatorNightFuelLitres` (218-225), low-reserve alert (605-627).
- Power bridge: `generatorInfrastructureFactor` (112-123) -> `generatorUsable` (124-141) -> `powerAvailable` (155-164).

## Stage index

1. [01 Identity/registration](stage-01-identity-registration-discovery.md) · 2. [02 Inspection/decay](stage-02-inspection-condition-decay.md) · 3. [03 Night failure](stage-03-night-failure-notices.md) · 4. [04 Field blocking](stage-04-field-blocking-work-gating.md) · 5. [05 Repair/restoration](stage-05-build-repair-condition-restoration.md) · 6. [06 Power interaction](stage-06-enterprise-service-interaction.md) · 7. [07 Storm/flood/weather](stage-07-storm-flood-weather-damage.md) · 8. [08 Observation/alerts](stage-08-observation-alerts.md) · 9. [09 NAV/write-down](stage-09-nav-write-down-scoring.md) · 10. [10 Failure modes](stage-10-failure-modes-recovery.md) · 11. [11 Profit/invariants](stage-11-profit-invariants-repeatability.md) · [Findings](findings-and-fixes.md) · [Verification](verification.md)

## Gate summary

| Gate | Result | Basis (source-verified) |
|---|---|---|
| Exposed | Pass with drift | One entry per tool; fallback over-advertisement (F-06) |
| Reachable | Pass | Phase/cash/seed gates; refuel tool targets power seam |
| Executed | Partial | Direct handlers + Night live; construct work-order path unreachable (F-01) |
| Effective | Partial | Failed asset disables power (bridge live); registration adds no capacity (F-G1); storm unwired (F-02) |
| Observable/recoverable | Partial | Status rich; observation + notice map incomplete (F-04) |
| Settled/durable | Partial | Single NAV aggregator; opening asymmetry (F-07); divergent helper (F-06) |
| Repeatable/economical | Not verifiable | Persistence source-verified; no runtime season |

## Ranked findings

- **F-01 [High]** construct work orders cannot restore this asset through the normal order path
- **F-02 [High]** storm damage never reaches this asset
- **F-03 [Medium]** scheduler field-block pause hides the failed asset
- **F-04 [Medium]** observation omits assets; due/kind notices lack an enabling tool
- **F-05 [Medium]** `protect_flood_assets` refuses infrastructure asset ids
- **F-G1 [Medium]** registering the generator asset creates no power capacity/fuel/auto-transfer
- **F-07 [Medium]** registration at 80% creates an opening NAV/cash asymmetry
- **F-06 [Low]** schema over-advertisement and divergent/dead helpers

**Now-fixed items: none.** All prior findings were re-verified as present. One refinement: the condition-to-power bridge the prompt asks to "require" now EXISTS (`generatorInfrastructureFactor`), so F-G1 is narrowed to the registration-to-capacity/fuel seam rather than a wholly missing bridge; this is a source-verified narrowing, not a fix of the underlying gap.
