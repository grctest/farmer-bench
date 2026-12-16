# Findings and fixes — pumpkin

Severity per the shared contract. All source-derived; none runtime-probed.

## Resolved since prior audit

No prior audit was consulted (historical only).

## F1 (Medium) — No dedicated pollination alert during bloom

- Where: `pumpkin.json#pollination_effect: strong`; `pollinationSensitivity` (`src/farmbench/engine/bees.ts`); field status exposes `pollinationPct` (`src/farmbench/engine/observe-views.ts#harvestExplainView`), but no alert naming `manage_bees` was found at bloom.
- Consequence: the agent can see a low `pollinationPct` only by reading status, not through an actionable alert before fruit set closes.
- Exact fix: emit a bloom-time alert when hive coverage is below the strong-pollination target, with `manage_bees` as `enablingTool`.
- Negative regression: no hives at bloom → alert present, realized pounds lower.
- Positive regression: hives present → no alert, higher pounds.

## F2 (Low) — Holding temperature is observed through storage status, not a lot-level alert

- Where: `produceHoldingLoss` (`src/farmbench/engine/crop-quality.ts:784-840`), `PUMPKIN_CHILLING_INJURY_MAX_C = 10` (789), storage tool caller (`src/farmbench/tools/registry/storage.ts:3145`).
- Consequence: the sub-10 °C injury is a live mutation, but the earliest warning is the storage readout rather than a notice tied to the specific lot before irreversible loss.
- Exact fix: publish a lot-level cold/warm holding alert with the current temperature/RH and an enabling re-cool action.
- Negative regression: hold at 4 °C for a week → chilling share > 0 and alert present.
- Positive regression: hold at 12 °C → no chilling share.

## F3 (Low) — Contract gate is strict for pumpkin

- Where: `CONTRACT_SALE_STRICT_CROPS` (`src/farmbench/engine/timing-curves.ts:1069-1072`); `contractSaleRefusal` (`src/farmbench/engine/market-sale-paths.ts:118-132`).
- Status: intentional; a pumpkin lot without a signed buyer is refused rather than sold at a fallback. No fix; documented so an audit does not call it a missing sale path.
