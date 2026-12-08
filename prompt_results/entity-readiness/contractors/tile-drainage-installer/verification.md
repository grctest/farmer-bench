# Verification - tile drainage installation

## Method

Source-first audit of the current tree. Verified in this session:

- `src/farmbench/engine/contractor-capacity.ts`: `BASE_RATE_CENTS.tiling = 12000`, `PEAK_WEEK.tiling = 38`, `BASE_POOL_CREW_DAYS.tiling = 12`, 3-week spread, 25% cancellation.
- `src/farmbench/tools/registry/machinery/hire-contractor.ts`: tiling branches (323, 531, 571, 1044) and the ledger `tileInstalled ? 'structures' : 'contractor_expense'` at ~1085.
- Installed tile is field state consumed by the drainage/trafficability systems (shared with the tile-drainage-farmer audit).

## Not verified

- Runtime dispatch, blowout/outlet maintenance interaction and reputation deltas.
- Any economic outcome (no probe).

## Enhancement pass

Re-verified against current source; no runtime probe. Fixed setup if runtime were probed: seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days; runtime was not re-probed.

- Re-verified: `BASE_RATE_CENTS.tiling = 12_000`, `PEAK_WEEK.tiling = 38`, `BASE_POOL_CREW_DAYS.tiling = 12`, `CONTRACTOR_CANCELLATION_PCT = 0.25` (`contractor-capacity.ts:60-102`); rate `base * (1 + 1.5 * booked^2)` capped at 2.5x (`commercial-helpers.ts:16-29`); standing factor `0.8 + score/250` applied to capacity only and capped at physically free crew-days (`contractor-capacity.ts:385-395`, `:499-514`).
- Re-verified: `+2` standing on an honoured job (`hire-contractor.ts:1136-1150`, `coop-system.ts:1248-1275`) and `-3` plus 25% forfeiture on cancellation/lapse (`coop-system.ts:578-636`).
- Re-verified: the durable drainage effect - `installTile` writes `field.drainage` (`tile-drainage.ts:161-168`), `blowoutProbabilityForField` reads it (`agronomy-field-weather.ts:70-97`) and agronomy consumes `tileInstalled` (`agronomy.ts:1404-1463`). TT-N1 is confirmed: the completed cost debits `structures` while the forfeiture debits `contractor_expense` (`hire-contractor.ts:1091`; `coop-system.ts:595`, `:1241`).
- Corrected: stage 2 - the tiling service does not run through `applyFieldOperationCompletion`; that path is `operation === 'till'` (`hire-contractor.ts:1057-1083`). Tiling calls `contractorTileInstallEffect` (`:1044-1056`; `coop-system.ts:720-757`). The cited lines drifted by one (current 324, 532, 572, 1045; ledger 1091).
- Corrected: stage 5 - the booking horizon and scan are 8 weeks, not 9 (`hire-contractor.ts:171`, `:493-528`; `machinery.ts:1927`). The prompt says 9 weeks; current source is 8.
- Corrected: stages 3 and 9 - the `structures` posting is real but is not part of NAV (NEW-01).
- Corrected: stage 8 - the penalty is forgiven when cash is short on the lapse path (NEW-02).
- Queries used: grep `BASE_RATE_CENTS|PEAK_WEEK|BASE_POOL_CREW_DAYS|CONTRACTOR_CANCELLATION_PCT|CONTRACTOR_RATE_CEILING_MULTIPLE`, `installTile|contractorTileInstallEffect|tileInstalled|blowoutProbabilityForField`, `nextWeekWithCapacity|reputationAdjustedContractorCapacityPct|contractorQuotedRateCents|bookContractor`, `settleBookingForfeiture`; reads of `engine/contractor-capacity.ts`, `engine/commercial-helpers.ts:1-60`, `engine/coop-system.ts` (520-650, 700-890, 890-1210, 1210-1278), `tools/registry/machinery/hire-contractor.ts` (130-250, 300-420, 420-720, 820-1190), `tools/registry/machinery.ts:1880-2016`, `engine/scoring.ts` (240-360, 545-760, 1200-1280), `engine/tile-drainage.ts` (120-200, 590-680) and `lat.md/machinery-labor.md`.
- Evidence classes: every enhancement claim is source-verified; none is runtime-probed.
