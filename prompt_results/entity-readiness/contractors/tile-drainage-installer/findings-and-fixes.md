# Findings and fixes — `tiling` custom hire (tile drainage installer)

Source-only; all findings **source-verified** against current `src/farmbench`. No runtime probe.

## TD-01 — High: advertised rate curve is dead; tiling is charged a fixed 95000¢/acre
**Where.** `tools/registry/machinery.ts#publishedRatePerAcreCents:473-485` returns `tileInstallationCostCents(1, DEFAULT_TILE_SYSTEM)` for `service==='tiling'`; the same override appears at `2310-2314`, `2340-2343`, `2498-2501`. `engine/tile-drainage.ts:68-73` sets `installCostCentsPerAcre: 95000`; `tileInstallationCostCents:141-150` returns `acres * 95000`. `contractor-capacity.ts:64` (`BASE_RATE_CENTS.tiling = 12000`) and `commercial-helpers.ts#contractorRate:16-29` (2.5× ceiling = 30000) are never used for tiling price.
**Impact.** The prompt's 12000 × (1+1.5×share²), capped 30000¢/acre, is not the charged rate: a 1-acre install costs 95000¢ (~3× the ceiling, ~8× the base) regardless of week or booked share. The `quotedRateCents` published by `get_contractor_market`/`get_machinery_status` is also the fixed cost (`machinery.ts:550-554`), so disclosure is internally consistent but economically far from the contract. Materially misleading and economically exploitable only in the sense of overcharging the agent; no cash is minted.
**Fix.** Decide one authority: either price tiling through `contractorRate(BASE_RATE_CENTS.tiling, adjustedRemainingPct)` with the published 2.5× cap, or update the documented base/ceiling to `tileInstallationCostCents` and remove the dead `BASE_RATE_CENTS.tiling`/curve claims for this service. Keep the `structures` posting (see TD-04) if treated as a capital install.
- Positive: the published quote for week 38 equals the amount charged and lies within the documented ceiling.
- Negative: a caller-supplied rate cannot change the tiling charge or capacity at any week.

## TD-02 — Medium: drainage applied by `contractorTileInstallEffect`, not `applyFieldOperationCompletion`
`machinery.ts:2865-2877`, `coop-system.ts:643-680,783-786` vs prompt stage 2. The generic `till` branch using `applyFieldOperationCompletion` is at `machinery.ts:2878-2904` and is unreachable for `service==='tiling'`.
**Impact.** Auditors probing for `applyFieldOperationCompletion` will not find the drainage path; the real effect (`installTile`, `tileWaterloggingRelief`) is nonetheless durable. Documentation/symbol drift, not a dead mechanic. Fix: document `contractorTileInstallEffect` as the tiling completion authority or route tiling through `applyFieldOperationCompletion` with a tile effect. Positive: a tiled field's drainage state changes through the named completion. Negative: no double install on an already-tiled or frozen field.

## TD-03 — Medium: trafficability and no-till gates do not cover `tiling`
`machinery.ts:2110-2121` (`service==='till'` only, `tillageSystemForbids`), `2122-2136` (`service==='till'` only, `isTrafficable`); the `tiling` branch at `2137-2152` checks only already-tiled and frozen soil.
**Impact.** A waterlogged/saturated field — the very condition a tile installer is hired for — can be booked without the trafficability refusal that the generic `till` service faces, and a no-till field can be tiled without a `TILLAGE_SYSTEM_CONFLICT`. Fix: add an explicit, tiling-appropriate trafficability/outlet precondition (installation may proceed on wet soil but must refuse when a standing crop would be destroyed), or document why tiling is exempt. Positive: an exhausted/waterlogged field returns a specific enabling notice. Negative: a frozen or already-tiled field is still refused.

## TD-04 — Low: settlement debits `structures`, not `contractor_expense`
`machinery.ts:2948`; `coop-system.ts:1164`. Prompt stage 9 expects `contractor_expense`. A capital install booked to `structures` is defensible, but the disclosure drifts. Fix: document the capital-account choice or use `contractor_expense` consistently. Positive: one balanced posting to one documented account. Negative: no posting is duplicated.

## TD-05 — Low: no compact-observation alert for a tiling booking
`observe-alerts.ts#tillBookingAlerts:1613-1634` filters `productId==='till'`; `buildObservation` publishes only `allowExternalLabor` (`observe.ts:2443`). The hire/Night responses do disclose `tileInstalled` and relief (`machinery.ts:3038-3039`; `coop-system.ts:1190`). Fix: extend the alert filter to include `tiling` and name blowout/outlet repair next steps. Positive: an actionable tiling alert appears. Negative: no tiling booking emits no alert.

## TD-06 — Low: stale prior findings resolved in current source
Prior folder claimed fractional-acre crash, no Night +2, unadjusted market, owned-machine wear, unforfeited expiry and year-blind booking capacity. Current source: `machinery.ts:2156-2166,546-570,2955-2957,3041-3043,500-507`; `coop-system.ts:1171-1198,914-962`. Mark resolved; reissue only current defects.

No source, test, catalog, config or `lat.md/` file was modified.
