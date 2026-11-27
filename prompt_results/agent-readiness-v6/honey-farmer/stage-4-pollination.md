# Stage 4 — Pollination

**Question:** Do offer discovery, `accept_contract`, `hiveCount`/`effectiveHives`, `requiredHivesPerAcre`, reserved colonies, field seams, windows and booking-fee settlement work with standing effects for missed contracts?

## Evidence matrix

| Claim | Source | Class | Status |
|---|---|---|---|
| Contract tools registered | `src/farmbench/tools/livestock/registry-apiary-contracts.ts#manageApiaryContracts`; `apiaryToolEntries` group | source-verified | Pass |
| `requiredHivesPerAcre` and `effectiveHives` are live | `src/farmbench/engine/bees.ts` lines 534,667; used by `tools/registry/observability.ts:670–716` and `engine/crop-completion.ts:2129` | source-verified | Pass |
| Pollination factor reaches crop settlement | `engine/bees.ts#pollinationFactor` line 574; consumed via crop-completion pollination factor input | source-verified | Pass |
| No-delivery contracts settle as a booking fee | v4 wave-1 fix (`settlementKind`) in `lat.md/agent-readiness.md` and `lat.md/remediation-state.md`; `assertApiaryContracts` (`state/invariants-livestock.ts:514`) | source-verified | Pass |
| `assertApiaryContracts` validates contracts | `engine/state/invariants-livestock.ts:514` | source-verified | Pass |
| Stand plan required only for paid pollination | `registry-apiary-upkeep.ts#requireStandPlan` | source-verified | Pass |
| Pollination alerts with enabling tools | `engine/bees.ts` alert block; `observability.ts` deficit/risk rows with `enablingTool: manage_bees` | source-verified | Pass |

## Trace

- **Public tools/actions:** `manage_bees action:offers|accept_contract|inspect_contracts`, `action:place` with `standPlanId`.
- **Handler:** `manageApiaryContracts` lists season offers with `hiveCount`, `requiredHivesPerAcre`, window and contract terms; acceptance reserves colonies and writes a contract record.
- **Engine mutation:** contract state, reserved colony ids, field seam, booking-fee or revenue settlement key.
- **Night caller:** apiary and crop completion paths read `effectiveHives`/`pollinationFactor`; missed contract standing in market/community systems.
- **Observation:** observability rows show `effectiveHives`, `hivesRequired`, `pollinationFactor` and `enablingTool` (`manage_bees` or `spray_field`).
- **Ledger/NAV:** booking fee or revenue posts once; standing affects later quotes.

## What works

Pollination is not advisory-only: `effectiveHives`/`requiredHivesPerAcre` feed both observation and the crop completion path, so hive placement changes a crop's yield factor. A no-delivery contract now settles a booking fee that passes the apiary-contract invariant, closing an older probe-confirmed defect.

## What is broken or missing

Reserved colonies are excluded from honey harvest (`harvestApiaryHoney` excludes rented hives), so a pollination-heavy apiary can have high standing but low honey output; no single view quantifies the tradeoff. The `settlementKind` on a no-delivery contract is not surfaced in `inspect_contracts`, so an agent may expect revenue that is actually a fee.

## Fix

Add `settlementKind`, `reservedColonyIds` and `expectedHoneyOpportunityCost` to `inspect_contracts` rows, and expose `effectiveHives` in `get_apiary_quality`.

## Regression scenarios

- **Positive:** accept a contract with enough effective hives → crop completion consumes the pollination factor and cash settles once.
- **Negative:** accept a contract with no delivered colonies → booking-fee settlement with `settlementKind`, invariant holds and no phantom revenue.
