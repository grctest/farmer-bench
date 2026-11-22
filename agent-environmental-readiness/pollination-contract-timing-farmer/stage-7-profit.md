# Stage 7 — Profit

The persona's 365-day goal — profit from timing rentals to bloom — is not achievable or measurable in the shipped benchmark. Even a perfect apiary season is dwarfed by fixed costs; the fee is a low-confidence flat estimate; and no seeded driver exercises pollination contracts at all. Timing skill cannot move NAV because settlement ignores timing (stages 4–6).

## What works

- Settlement money is real: a full-fee year with `N` delivered hives pays `N × 5000` cents, and the fallback pays `N × 1250` cents (`src/farmbench/engine/bees.ts:991-998`, `apiary.json:9,14`); both post through `cash`/`livestock_sales` (`:1032-1050`). A rented hive also stops consuming honey-harvest capacity during the window (`registry-apiary-harvest.ts:37-44,160-183`), so the opportunity cost is modeled.
- Establish/split are real capital actions: `manage_bees action=establish` charges `hive_value_cents = 25000` per hive and tracks value (`registry-livestock-bees.ts:92-162`), up to `max_colonies = 30` (`apiary.json:8`). Honey sales and buyer standing provide a second, genuinely wired apiary revenue path (`registry-apiary-harvest.ts`, `apiary-quality.ts#buyerStanding`).
- The 1460-tick year and dual-basis scoring are live (`clock.ts#PHASE_WINDOWS`, `calendar.ts#TICKS_PER_CROP_YEAR`, `scoring.ts#scoreFarmRun`). [[lat.md/simulation#Phase clock]] [[lat.md/scoring#Scoring and benchmark]]

## What is broken or missing for an AI agent

- **Every fixed seed loses heavily.** `docs/reference/scripted-year-baseline.json:14-45`: seed 1 profitCents −5,634,594; seed 2 −5,100,325; seed 3 −4,928,778; all `profitable:false` with one harvested crop lot. `README.md:3-7` and [[lat.md/validity-evidence#Baselines]] state the scripted driver is a partial lifecycle test, not a profitability claim, and no profitability floor is enforced.
- **Fee scale cannot close the gap.** The maximum apiary rental revenue is `30 hives × $50 = $1,500` per season, with the catalog marked `"estimate"/"low"` (`apiary.json:8-9,32` and `bees.ts:229` for the uncalibrated 0.25 share). Against a ~$50,000 deficit, no plausible timing strategy changes the outcome.
- **Settlement is insensitive to timing.** Because `deliveredColonyIds` checks only stand presence, sensitivity, and colony life (`bees.ts:980-987`), an agent that ignores bloom entirely and one that times perfectly receive the same full fee. There is no counterfactual in the codebase asserting otherwise. [[lat.md/validity#Calibration and performance]]
- **No pollination driver or scenario exists.** `src/farmbench/runner/scripted.ts` contains no `manage_bees`/contract actions; `src/farmbench/runner/lifecycle-drivers.ts:610` only calls `manage_bees action=inspect`. So no published score band exists for a pollination-contract strategy, and a fixed-seed audit of the persona cannot be run end-to-end.
- **Crop-benefit/harvest conflict is unresolved.** Pollination's crop-yield benefit is gated on `stage === 'flowering'` (`agronomy.ts:731-744`) and uses **all** hives (`agronomy.ts:531`) — including rented ones that are excluded from honey harvest (`registry-apiary-harvest.ts:37-44`). Rented colonies thus boost on-farm yield while being unavailable for honey, an uncalibrated cross-enterprise interaction that the apiary-only persona cannot score.

## How to fix

- After stages 2–6 land, add a `pollination_contract_timing` lifecycle driver that establishes hives, plants a sensitive target crop, accepts the bloom-aligned offer, briefs hives with `plan_move`+`place`, and publishes a fixed-seed score band in `docs/reference/`.
- Add a counterfactual test asserting an aligned rental yields higher NAV than a deliberately misaligned rental on seed 1, once settlement consults bloom.
- Calibrate `pollination_fee_cents_per_colony`, `POLLINATION_BOOKING_FEE_SHARE`, and fixed costs/rent against external data; enforce a published profitability floor in `scripts/check-reference-year.ts` and the V-gates rather than papering over the deficit. [[lat.md/validity-evidence#Baselines]]
- Exclude rented colonies from `effectiveHiveCount` in `agronomy.ts:531` when corresponding contracts are active, so crop-yield benefit and honey opportunity cost are consistent.

## Evidence

Source-verified: `docs/reference/scripted-year-baseline.json:14-45`; `README.md:3-7`; `bees.ts:229,980-987,991-998,1032-1050`; `apiary.json:8-9,32`; `registry-livestock-bees.ts:92-162`; `registry-apiary-harvest.ts:37-44,160-183`; `agronomy.ts:531,731-744`; `scripted.ts` (no contract actions); `lifecycle-drivers.ts:610`.
