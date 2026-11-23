# Stage 7 — Channel access

The agent needs decertification to close premium channels rather than merely relabel them. `sell_direct` enforces `channel.requires_certification` through `activeCertifications`, so a suspended `local_csa` claim really returns `CERTIFICATION_REQUIRED`. What does *not* flow from certification is buyer standing: standing is changed by direct-sale success and delivery misses only, so a certificate never improves (or damages) reputation.

## What works

- `sell_direct` (`src/farmbench/tools/registry/market-channels.ts:205-214`) looks up the channel from the catalog (`:231-240`), checks `channel.requires_certification` against `activeCertifications(state, definitions, clock)` and returns `CERTIFICATION_REQUIRED` with the required id when absent (`:271-294`).
- The only gated channel is `food_hub` (`src/farmbench/catalog/data/markets/markets.json:76-101`, `requires_certification:'local_csa'`, `price_premium_pct:8`, `daily_capacity_units:2500`). `local_csa` is 0-year (`certifications.json:57-68`), so an agent can actually qualify in one season.
- Because `activeCertifications` filters on `certificationStatus === 'certified'` (`src/farmbench/engine/certifications.ts:136-159`) and `certificationStatus` returns `suspended` during the suspension window (`:67-75`), decertification genuinely removes channel access — not just a label. A unit test asserts the food-hub sale requires certification (`tests/unit/engine/markets-certification-contracts.test.ts:229-261`).
- A successful direct sale updates `counterpartyStanding[channelId]` with `clampStanding(standing + directStandingDelta(true,true))` (`src/farmbench/tools/registry/market-channels.ts:588-612`; helpers at `src/farmbench/engine/direct-channels.ts:78-96`), and a delivery miss docks standing via `deliveryWindowStandingDelta` (`src/farmbench/tools/registry/markets.ts:632-652`). [[lat.md/marketing-channels#Direct channels]] [[lat.md/community-welfare#Counterparty reputation]]

## What is broken or missing for an AI agent

- **No certification → standing/reputation link.** `src/farmbench/engine/reputation.ts` and `community.ts` contain no certification references (caller trace); `reputationPriceMultiplier` (`src/farmbench/engine/reputation.ts:61`, consumed at `src/farmbench/engine/market-sale-paths.ts:129` and `market-system.ts:831`) prices trust from sale history only. The persona's certificate multiplies price through `resolveCertificationSale` but never earns better buyer terms.
- **Channel access is not observable before the sale.** Neither `buildObservation` (stage 1) nor `get_certifications` names the channels a certificate unlocks; the agent discovers `CERTIFICATION_REQUIRED` only by attempting `sell_direct`.
- **Only one channel is gated.** The certified `organic_transitional` certificate (9% premium) does not unlock any channel; the channel gate is reserved for `local_csa` (12% premium). An agent optimizing purely for the organic-premium lens gets no channel-side benefit, and the doc's "certified channels" promise is narrower than it sounds. [[lat.md/marketing-channels#Direct channels]]
- `get_certifications` reports `active` ids (`src/farmbench/tools/registry/certification.ts:277-281`) but not which channel each id unlocks, and `buildObservation` has no `premiumChannels` slice, so the agent cannot plan a channel-switch after certification.

## How to fix

- Add a `certificationStandingDelta` (or extend `directStandingDelta`) so an active, record-complete certificate earns a small buyer-standing bump on certified channels, and a failed audit docks it; wire it into `sell_direct` alongside the existing `directStandingDelta` call (`market-channels.ts:588-612`).
- Publish `requires_certification` channels in `get_certifications` and the proposed observation `premiumChannels` slice, with `enablingTool:'sell_direct'`, so access is known before the attempt.
- Add a regression test: certify `local_csa`, sell through `food_hub`, fail an audit, and assert the next `sell_direct` returns `CERTIFICATION_REQUIRED` plus a lower standing.

## Evidence

Source-verified: `src/farmbench/tools/registry/market-channels.ts:205-294,588-612`; `src/farmbench/catalog/data/markets/markets.json:76-101`; `src/farmbench/catalog/data/certifications/certifications.json:57-68`; `src/farmbench/engine/certifications.ts:67-75,136-159`; `src/farmbench/engine/direct-channels.ts:78-96`; `src/farmbench/engine/reputation.ts:61`; `src/farmbench/engine/market-sale-paths.ts:129`; `tests/unit/engine/markets-certification-contracts.test.ts:229-261`. Fixed-seed probe unavailable (canonical JSON `TypeError`, see folder README).
