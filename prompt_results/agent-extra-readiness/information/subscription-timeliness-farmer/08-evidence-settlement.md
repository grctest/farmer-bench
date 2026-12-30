# 08 — Evidence and settlement

Question: does a fixed-seed 365-day year produce observable evidence that paid fidelity/timeliness landed, or is the mechanic cosmetic?

## What kind of evidence exists

- `probes/probe-subscription-loop.seed1.ts` — a fixed-seed, public-dispatcher
  A/B for subscribe, fidelity, lag, delivery, cost settlement and the price
  decision multiplier.
- `probes/probe-subscription-variants.seed1.ts` — a seed-1 five-day persistence
  run plus a day-365 expiry-boundary probe (clock set to day 365, then next
  year day 1).
- `probes/probe-subscription-metadata.seed1.ts` — orientation and metadata
  integrity checks.

A full 1,460-tick (365-day) dispatcher run was **not** executed in this pass.
The committed benchmark (`realism/bench/bench.json`) measures one full year at
`2,407,857 ms` (~40 minutes) in this environment, and a 30-day sleep probe took
5m01s; running the full year through the dispatcher was not practical within
the audit. This is recorded as a verification gap, not a code failure.

## Five-day persistence probe (seed 1)

`probes/probe-subscription-variants.seed1.out` → `multiDay`:

- `subscribe market_news` on day 1 → `OK`, `expiresAt: day 365`.
- Days 1–5: `askCode: OK` each day, `lagDays: 0`, `dueAt` equals the request
  day, `costCents: 0`, `observationFidelity: 0.325`.
- A delivered signal exists after every night with a changing value
  (`476.92, 506.48, 558.76, 478.15, 526.57`) and band
  (`116.25, 123.5, 136.25, 116.75, 128.5`).
- `get_observation` reports `subscriptionIds: ['market_news']` and
  `observationNoiseMultiplier: 0.65` on every day.
- Cash drifts down through normal daily costs; the only subscription charge is
  the day-1 `24,000c` debit (recurring visit fee is `0`).

## Year-boundary probe (seed 1)

`probes/probe-subscription-variants.seed1.out` → `expiryBoundary`:

- On day 365 the subscription is still active (`activeOnDay365: 1`,
  `noiseMultiplierOnDay365: 0.65`).
- On year 1 day 1 it is inactive (`activeOnNextYearDay1: 0`,
  `noiseMultiplierOnNextYearDay1: 1`).

This matches the documented inclusive 365-day term
(`createActiveSubscription` uses `addInfoDays(startedAt, durationDays - 1)`).

## Year-scale settlement artifact

`docs/reference/scripted-year-baseline.json` contains the published 365-day
reference attempts and lens counterfactuals. The
`advice-rumour-price-signal-farmer` lens (seed 3) has `deltaCents: 16452`
against its control; the `price-forecast-farmer` lens has `deltaCents: 15453`.
This confirms the price/advice pathway changes settled cash over a full year,
but it is an advice/forecast lens, not a subscription-specific run.

## Is the mechanic cosmetic?

**No.** The subscription is a live state mutation and every paid-for effect is
observable at seed 1:

1. cash debit and 365-day record,
2. lower noise multiplier and tighter error band (and closer scouting reads),
3. real lag reduction with same-night delivery for covered sources,
4. waived visit fee with a matching ledger difference,
5. a delivered price signal that the live `sell_spot` chain turns into a
   capped price change.

The mechanic is **bounded** by the defects: weather advice cannot deliver
(F-01), orientation omits the catalogue before a state write (F-02), coverage
metadata can be wrong (F-03) or retroactive (F-04), and `advisory_desk`'s fee
waiver is vacuous (F-05).

## Verdict

**Works with defects; not cosmetic.** Multi-day and year-boundary evidence is
runtime-probed at seed 1; a full 365-day subscription dispatcher run remains an
explicit verification gap.

## Evidence class

- `doc-verified` — `lat.md/information-programs.md#Sensors and subscriptions`.
- `source-verified` — `info-subscriptions.ts#createActiveSubscription`,
  `activeSubscriptions`, `infoDate`/`addInfoDays` (365-day algebra).
- `runtime-probed` — `probes/probe-subscription-variants.seed1.ts`,
  `probes/probe-subscription-loop.seed1.ts` (seed 1).
- `artifact-verified` — `docs/reference/scripted-year-baseline.json`,
  `realism/bench/bench.json`.

