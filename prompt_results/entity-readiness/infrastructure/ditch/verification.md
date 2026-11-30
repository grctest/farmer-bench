# Verification — `ditch` re-run

## Audit posture

- Direct reads of current `src/farmbench/**` and the permitted `lat.md/**` design docs on 2026-11-28. No `bun test`, full check chain, model provider, or dispatcher probe was run (no explicit operator authorization).
- Persona/evidence basis: seed `context.seed` required by `inspect_infrastructure_asset` and supplied by `automation.ts#runNightAutomations`; ruleset `standard`; canonical opening with an agent-registered `ditch`; horizon 365 days / 1,460 ticks. No runtime evidence is claimed.
- Evidence classes: every claim below is **source-verified** (current source read); design-doc statements are **committed-artifact** intent; prior audit packs are **historical/committed-artifact** and cannot establish current status; runtime behavior is **not re-probed**.

## Cross-checks performed

| Check | Result | Source |
|---|---|---|
| `ditch` in asset kinds, due day 90, cost 100,000c, 1..365/0..100/≤100 bounds | Pass | `infrastructure-service.ts#infrastructureDueDay`, `infrastructureRegistrationCostCents`, `infrastructure-assets.ts#assertInfrastructureState` |
| Inspection formula and seeded stream | Pass | `infrastructure-assets.ts#inspectInfrastructureAsset` (machinery stream `infrastructure:<id>`) |
| Night failure risk and 15-point condition loss, notices | Pass | `infrastructure-assets.ts#advanceInfrastructureNight`, `automation.ts:385` |
| Field block and work gating live | Pass | `infrastructureBlocksField`, `housing.ts#checkPastureCapacity`, `field-work-irrigation-gates.ts`, `scheduler/index.ts:826-862` |
| Direct repair and NAV restoration | Pass | `infrastructure-assets.ts#repairInfrastructureAsset`, `scoring.ts#computeNav` |
| Construct-work-order path | Fail | DIT-02 |
| Storm damage reaches asset | Fail | DIT-01 |
| Flood protection accepts asset id | Fail | DIT-03 |
| Observation discloses asset and enabling tools | Partial | DIT-04 |
| Due notice once per year | Fail | DIT-05 |
| Single NAV pricer | Fail | DIT-08 (low) |

## Resolved since prior packs

1. Structured scheduler block now names failed asset ids/kinds and `repair_infrastructure_asset` (prior F-03).
2. Fallback tool schema no longer advertises ignored registration economics keys (prior F-06 schema leg).

## Limits

Source-derived arithmetic can establish the registration NAV asymmetry and the unwired storm path, but cannot prove any dispatcher path succeeds. The 365-day economic reconciliation therefore remains **not verifiable** by this audit.

## Renewal verification

Renewal date 2026-11-30. Verified by direct `grep`/read of current `src/farmbench/**` for the exact symbols cited in the prompt "Current implementation notes (post-remediation)" and in the stage renewal paragraphs; the `lat.md/` implementation map was used only for orientation. No live model provider, dispatcher probe, `bun test`, check chain or full test suite was run, so nothing here is runtime-probed. Prior artifacts remain labelled committed-artifact/historical.

Exact source reads used (direct `src/farmbench/**` reads, this renewal): `infrastructureDueDay`, `advanceInfrastructureNight`, `observe-alerts.ts#noticeEnablingTool`, `scheduler/index.ts#infrastructureFieldGate`, `infrastructure-service.ts#fieldInfrastructureServiceFactor`, `events.ts#createEventSystem (assetIds)`, `infrastructureAssetNavCents -> scoring-nav-helpers.ts#infrastructureAssetNavValueCents`, `computeNav`, `scoring.ts#computeNav`, `capped service factors`.
