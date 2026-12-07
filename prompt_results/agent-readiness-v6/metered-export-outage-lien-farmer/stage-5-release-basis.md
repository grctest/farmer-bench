# Stage 5 - Release and basis

A posted payoff releases the lien, one metered settlement posts cash, and the same asset is valued once in the forced-liquidation basis.

## Evidence matrix

| Gate | Result | Evidence |
| --- | --- | --- |
| Exposed | pass | `pay_off_lien` and `release_lien` (`src/farmbench/tools/registry/finance-credit.ts:955,863`); export settlement (`diversification.ts:302-321`). |
| Reachable | pass | `release_lien` refuses until the secured debt is paid (`finance-credit.ts:888-896`), pointing at `pay_off_lien`. |
| Executed | pass | Release records lender consent after payoff (`finance-credit.ts:935`); export settles once (`diversification.ts:126`). |
| Effective | pass | After release `lienSaleGuard` returns allowed (`lender.ts:815-825`), so the shared settlement proceeds. |
| Observable | pass | Payoff artifact and `enablingTool` hints on refusal (`finance-credit.ts:895-896,1009,1061`). |
| Settled | partial | One metered settlement is guarded in the engine (prompt note re-verified as shared). NAV availability uses `derivePowerAvailabilityFactor` from the same persisted power state (`power-system.ts:175-195`); the full forced-liquidation basis was not re-derived line by line in this audit. |
| Repeatable | pass | Once settled, the alias returns `NOTHING_TO_SETTLE` (`diversification.ts:137-139`). |

## Full trace

- Public tool / action: `pay_off_lien`, `release_lien`, then `sell_power_export` / `settle_power_export`.
- Handler: finance-credit payoff/release handlers; `settlePowerExportTool`.
- Engine mutation: application markers updated; export credit posted.
- Scheduler / Night caller: `advancePowerNight` updates availability.
- Persisted state / invariants: pledge/release/payoff markers on `programsState.applications`; `power.availabilityFactor`.
- Observation / alert: lien refusal code and release hint.
- Ledger / NAV: payoff cash out, export cash in; `derivePowerAvailabilityFactor` is the NAV availability bucket.
- Source symbol: `finance-credit.ts#pay_off_lien`, `#release_lien`, `power-system.ts#derivePowerAvailabilityFactor`.
- Evidence class: source-verified for the release gating and settlement; committed-artifact/partial for the full NAV basis.

## Notes

- The availability bucket is opt-in (`applyPowerAvailabilityBucket` checks `powerAvailabilityBucketEnabled`, `power-system.ts:198-211`), so NAV only reflects outage coverage when that run option is enabled. This is documented behaviour, not a finding, but it means an outage's NAV effect is configuration-dependent.
