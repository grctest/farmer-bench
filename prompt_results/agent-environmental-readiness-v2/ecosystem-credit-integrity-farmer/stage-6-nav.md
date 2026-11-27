# Stage 6 — NAV (ecosystem-credit-integrity farmer)

## Design intent

`lat.md/scoring.md#NAV and outcomes` requires verified-but-unsettled credits to enter the scored balance sheet with a reconciled bucket and haircuts, not remain off-book.

## Exposed / reachable / functional — fully ready

- `ecosystemNavCents(record, program)` (`src/farmbench/engine/ecosystem-markets.ts#ecosystemNavCents:562-571`) returns `payment - registryFee` for `verified` records. It is called by `ecosystemCreditsNavCents` (`:384-403`, which filters out `note:'credits settled'`) and by `get_ecosystem_markets` (`tools/registry/advanced-systems.ts:197`).
- `ecosystemCreditsNavCents` is imported into `src/farmbench/engine/scoring.ts:27` and included in the NAV bucket set at `:125`, summed at `:475`, placed in the breakdown at `:517`, and given explicit holding/liquidation haircuts at `:579,607`. The old "display-only NAV" finding is resolved.
- `get_ecosystem_markets` publishes `navCents` and `totalNavCents` (`advanced-systems.ts:191-204`), and `buildObservationContext` publishes the verified-credit count (`observe-views.ts:920-922,932`).

## Broken / missing for an AI agent

- No blocking gap. The NAV bucket reconciles and is exposed on the read tool.
- The count in `buildObservationContext.externalities` is a verified-record count, not booked cents; an agent reading only the day prompt sees activity, not value. Low.

## How to fix

Include `ecosystemNavCents` (booked) in the observation `externalities` block alongside the verified count, so an agent can weigh settlement/verification decisions without an extra tool call.
