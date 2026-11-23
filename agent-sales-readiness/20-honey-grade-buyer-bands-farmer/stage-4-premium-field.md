# Stage 4 — Premium field

This is the suspected seam: `BuyerStanding.premiumPct` is an explicit, band-derived economic value that the design presents as part of buyer standing. **Broken.** The field is computed, stored in the transient return object, asserted in a unit test, and then dropped before persistence; no production price calculation reads it. The only standing-to-price effect is a hardcoded `1.06` for `preferred` in the channel gate, so a `reliable` buyer's +2% and a `suspended` buyer's −15% never reach cash.

## What works

- `buyerStanding` computes the field deterministically from the band: preferred +6%, reliable +2%, watch 0%, suspended −15% (`src/farmbench/engine/apiary-quality.ts#buyerStanding:264-275`), alongside `inspectionFrequency` (`:276-283`). A unit test asserts preferred > suspended (`tests/unit/engine/apiary-depth-e.test.ts:113-127`). [[lat.md/livestock#Apiary]]
- The band itself is not inert: `buyerChannelGate.priceMultiplier` is 1.06 for `preferred` and is applied to `baseRevenueCents` on the sale path (`src/farmbench/tools/livestock/registry-livestock-sales.ts:551-557,555`), so *one* band's premium happens to reach cash by a different route. [[lat.md/events-markets#Markets and prices]]

## What is broken or missing for an AI agent

- **No production reader exists for `premiumPct`.** A repo-wide caller trace across all `.ts` found the declaration (`apiary-quality.ts:221`), the computation (`:264,275`), and one test assertion (`tests/unit/engine/apiary-depth-e.test.ts:125`). No `src/` file reads `standing.premiumPct`. The certification, channel and input `premiumPct` hits (`tools/registry/certification.ts:155,230,257`; `tools/registry/market-channels.ts:389-391`; `tools/registry/inputs.ts:114-129`; `engine/certifications.ts:457-491`; `catalog/varieties.ts:158-163`) are unrelated fields. [[lat.md/agent-readiness#Sales and valuation prompts]]
- **The persisted standing shape cannot carry it.** `ApiaryBuyerStandingState` (`src/farmbench/engine/bees.ts:100-109`) publishes score, band and the raw contract counters only — no `premiumPct`, no `inspectionFrequency`. `derivedApiaryBuyerStanding` (`:140-171`) therefore discards both on every nightly derive. [[lat.md/livestock#Apiary]]
- **Both writers discard the field.** Harvest writes `{score, band, counters, timestamps}` (`registry-apiary-harvest.ts:209-220`); `manageBeesStanding` writes the same shape (`registry-livestock-bees-actions.ts:1357-1363`). The read tool `get_apiary_quality` reconstructs standing as `{score, band}` when a persisted value exists (`foundation.ts:395-405`), so even inspection cannot see the premium. [[lat.md/tool-catalog#Tool catalog#Observation and memory]]
- **The gate duplicates the value instead of reading it.** `priceMultiplier: input.band === 'preferred' ? 1.06 : 1` (`apiary-quality.ts:550`) hardcodes only the preferred band's 6%; reliable's 2% and suspended's −15% are absent. A change to `premiumPct` cannot change price, and a future "preferred = 8%" retune would silently desync the gate. [[lat.md/validity#Calibration and performance]]
- **`inspectionFrequency` is the same defect.** It is computed (`apiary-quality.ts:276-283`) and read only by `tests/unit/engine/apiary-depth-e.test.ts:126-127`; no inspection scheduling consumes it. This confirms the standing object is treated as a label plus counters, not an economic contract.

## How to fix

1. Add `premiumPct` and `inspectionFrequency` to `ApiaryBuyerStandingState` (`src/farmbench/engine/bees.ts:100-109`) and persist both in `derivedApiaryBuyerStanding` (`:140-171`), harvest (`registry-apiary-harvest.ts:209-220`) and `manageBeesStanding` (`registry-livestock-bees-actions.ts:1357-1363`).
2. Replace the hardcoded `1.06` in `buyerChannelGate` (`apiary-quality.ts:550`) with a value computed from the standing input's `premiumPct` (bounded, e.g. `1 + premiumPct/100` with explicit handling for the blocked `suspended` band).
3. In `sellLivestockProduct` (`registry-livestock-sales.ts:466-486,551-557`), pass the persisted `premiumPct` through to the gate and echo the applied premium in result data. Add a seeded four-band sale test asserting cash order preferred > reliable > watch > (blocked) suspended.
4. Surface `premiumPct` in `get_apiary_quality` (`foundation.ts:381-424`) and in the observation apiary slice (`observe.ts:212-225`).

## Evidence

Repo-wide `.ts` caller trace: `apiary-quality.ts:221,264-275,276-283,550`; `bees.ts:100-109,140-171`; `registry-apiary-harvest.ts:209-220`; `registry-livestock-bees-actions.ts:1357-1363`; `foundation.ts:395-405`; `registry-livestock-sales.ts:466-486,551-557`; `tests/unit/engine/apiary-depth-e.test.ts:113-127`. No runtime probe could confirm a band-differentiated sale: the single `--seed 1` probe aborted at driver start (F-10).
