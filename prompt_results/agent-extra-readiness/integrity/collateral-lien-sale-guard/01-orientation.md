# Stage 1 — Orientation

## Question

Does an agent see which assets are pledged, their lien status, and which lender remedies have cash consequences?

## Intended contract (docs)

`lat.md/finance.md#Lender covenants and collateral:25-29` publishes `recordCollateralPledge`, `recordLienRelease`, `lienSaleGuard`, `checkLenderCovenants` and `covenantRemedy` as the pledge/lien/covenant contract. `lat.md/finance-night.md#Lending and covenants:31-35` says covenants are checked at Night. `lat.md/land-water.md#Leases:13-17` and `lat.md/marketing-channels.md#Ecosystem markets:31-35` describe pledgeable leased-land and market-sale assets. `lat.md/tools.md#Observations:19-24` promises compact agent views of farm truth.

## What works

- The tools exist and are registered. The `--seed 1` registry scan found `pledge_collateral`, `release_lien`, `file_lender_package`, `get_lender_status`, and sale tools `sell_spot`, `sell_product`, `sell_direct`, `sell_land`, `sell_machine`, `settle_elevator`.
- `get_lender_status` is reachable (`ok: true`) and does surface **covenant** state: the day-1 probe already reported `covenantBreached: true` (driven by `insurance_maintained: false`), a full seven-row `covenants` array, `covenantInputs`, `borrowingBaseCents`, `lineLimit`, `rollover`, `standingBand` and `rating`.
- After a filed package and a breach, the season probe showed `standingBand` move from `WATCH` (no package) to `RESTRICTED` (package + breach), so the status read is live, not static.

## What is broken or missing for an AI agent

- **No pledge or lien in the status read.** `statusDataKeys` were exactly `borrowingBaseCents, covenantBreached, covenants, covenantInputs, navCents, reviewWindowOpen, package, filedDocuments, lineLimit, rollover, standingBand, rating, whatIf, termLoans, defaultedLoanId`. No `pledgedAssets`, `liensReleased`, or per-asset encumbrance field exists in `src/farmbench/tools/registry/finance.ts#get_lender_status:967-1096`.
- **No pledge or lien in the observation.** `buildObservation`'s 31 keys contain no pledge/lien field; the probe's `observationMentionsPledge: false`. An agent cannot answer "which of my assets are encumbered?" from any read tool.
- **The enforcement precondition is invisible.** `get_lender_status` reports a breach on day 1 even with no lender package filed, but `checkLenderCovenants` returns the state untouched unless a `lender_doc:*` application exists (`src/farmbench/engine/lender.ts:617-619`). Nothing in the status payload says "covenant checking is inactive until `file_lender_package`". The A/B probe confirmed a breach with no cash consequence in the unfiled arm.
- `min_current_ratio` is reported with `observed: null` because `Infinity` (zero current liabilities) is serialized to `null` — a misleading value for a text-only agent.

## Fix

1. Extend `src/farmbench/tools/registry/finance.ts#get_lender_status` data with `pledgedCollateralIds`, `releasedLienIds`, and `enforcementActive: lenderFiledDocuments(applications).length > 0`.
2. Add a compact `lender` view to `src/farmbench/engine/observe.ts#buildObservation` carrying the same three fields so a text-only agent sees encumbrances without a tool call.
3. Replace the `Infinity` observations in `src/farmbench/engine/lender.ts#covenantResults` with a finite sentinel or a string (`">= threshold"`) before serializing.

## Evidence citations

`src/farmbench/tools/registry/finance.ts#get_lender_status:967-1096`; `src/farmbench/engine/observe.ts#buildObservation`; `src/farmbench/engine/lender.ts#covenantResults:264-321`, `#checkLenderCovenants:617-619`; `--seed 1` probe fields `statusDataKeys`, `statusData.covenantBreached`, `observationKeys`, `observationMentionsPledge`, season `standingBand`.
