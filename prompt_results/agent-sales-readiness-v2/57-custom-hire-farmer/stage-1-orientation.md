# Stage 1: Orientation — The custom-hire farmer

**Stage verdict: works-with-gap.** Offers, standing and the enabling tool are published once an offer exists; `capCents` reports booked income, not the cap.

## Intent from the design docs
`lat.md/marketing-channels.md` describes custom-work offers; `lat.md/community-welfare.md#Community standing` describes standing effects; `lat.md/machinery-labor.md#Contractor capacity` constrains custom work.

## What the current source actually does
- **runtime-probed:** fresh seed-1 `get_observation.sales` has only `energyExport`; after `post_custom_offer {offerId:"c1", rateCents:1000, units:10}`, `sales.customHire = {offers:[{offerId:"c1", rateCents:1000, units:10, enablingTool:"record_ancillary_income"}], buyerStanding:50, capCents:null, enablingTool:"post_custom_offer"}`.
- **source-verified:** `src/farmbench/engine/observe-views.ts:1117` sets `capCents` from `state.extendedSystems?.ancillary?.incomeCents`, while the real caps are `phaseAncillaryCapCents` / `SEASON_ANCILLARY_CAP_CENTS` at `src/farmbench/engine/ancillary-income.ts:22-27`.

## Probe (fixed seed)
- Command: `node --import /tmp/opencode/register.mjs /tmp/opencode/b059-probe57.ts`
- Seed: `1`
- Observed ledger delta: cash 0; observation appears after posting an offer; capCents null/mislabeled
- Source symbols inspected: `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/engine/observe-views.ts:1106-1117`, `src/farmbench/engine/ancillary-income.ts#SEASON_ANCILLARY_CAP_CENTS`

## Fix / residual gap
See `findings-and-fixes.md` for the severity-ranked fix tied to this stage. A passing stage needs no code change; an advisory or dead stage names the live consumer that must be added.
