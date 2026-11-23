# Stage 8 — Settlement and evidence

Final question: does a fixed-seed 365-day year show net-metering value landing in cash, receivables, NAV, or buyer standing? **No power-derived value exists to land.** The single seed-1 probe succeeded and settled a real, profitable year — but that profit comes from the crop lifecycle; electricity appears only as a cash **cost**, and `receivables` is `0` at both ends of the year. [[lat.md/validity-evidence#Baselines]]

## What works

- **Real probe result (not fabricated):** `./node_modules/.bin/bun run farmbench run --driver scripted_farm_year --seed 1` completed one year in **1460 ticks** with `finalHash b5ec822f7f158b1ed41bf81a88461396f5da99689bbe68bcd128d7d9ebb74245`, `navCents 21374167`, `profitCents 240167`, `profitable: true`, one harvested crop lot, and `receivables: 0` in both opening and terminal score buckets. This exactly matches `docs/reference/scripted-year-baseline.json` (seed 1: opening 21,134,000 → terminal 21,374,167; profit +240,167; seeds 2/3 profit +1,400,425 / +1,761,889, all `profitable: true`).
- Cash, receivables, and NAV are real settlement buckets (`scoring.ts#scoreFarmRun`), and the irrigation electricity debit demonstrably reduces `cashCents` (`water-rights.ts:1050-1065`) — the cost side of power does reach cash. [[lat.md/simulation#Phase clock]]

## What is broken or missing for an AI agent

- **No power credit reaches any bucket (F-01, Critical).** `receivables: 0` at opening and terminal; no `other_income`/power-sale ledger entry exists for exported/credited power. The terminal `other_income`-style power revenue that *does* exist (`settleEnergyContracts`, `diversified-enterprises.ts:598-610`) requires a converted solar/wind field and is not exercised by the scripted crop year.
- Profit is **unrelated to the persona's strategy**: the scripted driver plants/harvests corn_early; it never reports an outage, never calls a power-sale tool (none exists), and never creates a power receivable. An agent perfecting net metering cannot move NAV because the mechanic is absent.
- The docs/artifacts disagree about profitability: root `README.md:3-7` and `lat.md/validity-evidence#Baselines` describe unprofitable/one-of-three-seed results, while the committed JSON and this probe show all three seeds profitable. The committed artifact and live probe are authoritative; the prose is stale. [[lat.md/validity-evidence#Baselines]]

## How to fix

- After F-01 is implemented, add a seeded net-metering driver/scenario that reports/consumes power and settles export credit; assert a nonzero power receivable/cash line and a higher NAV than a control that never exports.
- Publish the scenario's score band in `docs/reference/scripted-year-baseline.json` and regenerate with `bun run reference:year`; add `scripts/check-reference-year.ts` assertions for the new power buckets.
- Reconcile the stale profitability prose in `README.md` and `lat.md/validity-evidence` with the committed artifact.

## Evidence

Probe output (recorded verbatim in folder README): seed 1, 1460 ticks, finalHash `b5ec822f7f1…4245`, navCents `21374167`, profitCents `240167`, `profitable: true`, `receivables: 0`. Committed artifact `docs/reference/scripted-year-baseline.json:14-44`. Cost-side settlement `water-rights.ts:1050-1065`; generation-side (out of scope) `diversified-enterprises.ts:598-610`. README `README.md:3-7`. Runtime unreproducibility note: the environment intermittently returns `EIO reading .../src/farmbench/core/rng.ts`; this one probe succeeded and was recorded as observed (F-07). No live model provider used.
