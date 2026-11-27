# Stage 4 — Ecosystem value

The v1 finding that ecosystem credit NAV was read-tool-only is fixed. `ecosystemNavCents` now feeds `ecosystemCreditsNavCents`, which is a real NAV bucket in `collectRawSums`/`assembleNav` with a published 0.5 forced-liquidation haircut, and credits also settle cash through `settle_ecosystem_credits`.

## What works

- `ecosystemNavCents` (`src/farmbench/engine/ecosystem-markets.ts:562`) is called by `ecosystemCreditsNavCents` (`:385-401`) over verified unsettled records; its only other caller is the `get_ecosystem_markets` read tool (`tools/registry/advanced-systems.ts:197`). [[lat.md/marketing-channels#Marketing channels#Ecosystem markets]]
- `ecosystemCreditsNavCents` is imported by scoring (`scoring.ts:27`) and used in `defaultEcosystemCreditsCents` (`:117-151`) and `collectRawSums` (`:409-411`); `assembleNav` carries both `ecosystemCredits` and the alias `ecosystemCreditsNavCents` (`:474-475,495,516-517`), and `navAssetTotalCents` includes the bucket (`:783`).
- The forced haircut is 0.5 for both keys (`scoring.ts:578-579`) versus 1 in the holding basis (`:606-607`).
- `docs/reference/scripted-year-baseline.json:271-296` records `settle_ecosystem_credits` as `OK` with `targetValueFlowCents: 1,003,150` on seed 1, so the credit has a real cash path. [[lat.md/validity-evidence#Validity evidence#Baselines]]

## What is broken or missing for an AI agent

- The NAV bucket values **verified, unsettled** credits at gross, while the read tool reports net of registry fee and the cash path pays `ecosystemCreditPaymentCents`; no helper reconciles gross bucket, net tool figure and posted cash. (F-03)
- `ecosystemPermanenceClawback` is published but not wired to a live sale, so an early exit may not reduce the NAV bucket it created. [[lat.md/marketing-channels#Marketing channels#Ecosystem markets]]
- The read tool's figure and the NAV bucket use different names (`ecosystemNavCents` vs `ecosystemCreditsNavCents`), which is easy for an agent to mistake for two different assets.

## How to fix

1. Use one accessor for the credit bucket and report gross, registry fee, clawback exposure and settled cash side by side.
2. Wire `ecosystemPermanenceClawback` into the NAV bucket when a record exits early.
3. Add a seeded test asserting `ecosystemCredits` bucket delta equals cash posted minus documented fees.

## Evidence

`ecosystem-markets.ts:385-401,562`; `scoring.ts:27,117-151,409-411,474-475,495,516-517,578-579,606-607,783`; `advanced-systems.ts:197`; `docs/reference/scripted-year-baseline.json:271-296`. Probe unavailable (EIO).
