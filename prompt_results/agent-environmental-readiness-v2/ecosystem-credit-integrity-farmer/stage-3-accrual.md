# Stage 3 — Accrual (ecosystem-credit-integrity farmer)

## Design intent

`lat.md/marketing-channels.md#Ecosystem markets` sets per-acre annual rates and prices; credits must accrue from real enrolled acres and pay real cash, not appear as paper entries.

## Exposed / reachable / functional — wired and working

- `ECOSYSTEM_CREDIT_RATE_PER_ACRE_YEAR` (`src/farmbench/engine/ecosystem-markets.ts#ECOSYSTEM_CREDIT_RATE_PER_ACRE_YEAR:22-29`) publishes carbon 0.35, water_quality 12, biodiversity 1, nitrogen 8 units/acre/year.
- `ecosystemCreditUnits` (`:107-127`) computes `acres × years × rate × (1 - uncertainty%)`, and is called in `verifyEcosystemCredits` (`:261-266`) and `verifyEcosystemCreditsForYear` (`:311-316`). The one-year path (`ECOSYSTEM_SHORT_TERM_CONTRACT_YEARS = 1`, `:18`, `ecosystemShortTermProgram:50-57`, `ecosystemEnrollmentRecordForSeason:282-290`) prevents a multi-year windfall in a 365-day run.
- `ecosystemCreditPaymentCents` (`:550-559`) multiplies credits by the catalog `credit_price_cents`; it is called at verification to stamp `settlementQuoteCents` (`:273-276,320-323`), in `settle_ecosystem_credits` (`tools/registry/advanced-systems.ts:1503-1506`), in the nightly auto-settlement (`ecosystem-markets.ts:495`), in NAV (`:568`) and in clawback (`:587,604`).
- Uncertainty is derived from the record/program in the live state-backed path (`verifyEcosystemCreditsFromState:365-376`: remote-sensing programs get 5%), rather than being purely caller-seeded.

## Broken / missing for an AI agent

- The `nitrogen` rate has no catalog program row, so one published rate is unreachable in a normal season (Low).
- `measurementUncertaintyPct` remains an optional caller override in `enroll_ecosystem_market` (`advanced-systems.ts:1329-1337`) and the legacy verify path; an agent can still choose 0 uncertainty when using those entry points. The state-backed path uses the record's stored value first (`:365-367`), so an agent that sets 0 at enrollment keeps 0.
- Credit rates and prices are provisional constants, not calibrated bands with a published source register.

## How to fix

Remove or populate the `nitrogen` rate; derive uncertainty from program `measurement` plus a seeded `ecosystem.markets` draw at enrollment rather than trusting the caller; register the rates/prices in `catalog/provisional.ts` with a source entry.
