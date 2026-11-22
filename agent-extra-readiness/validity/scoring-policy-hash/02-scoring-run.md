# Stage 2 — Scoring run (`--seed 1`)

Does a fixed-seed season produce NAV and outcomes from the authoritative scoring function, observably?

## Probes run through the public CLI

```
bun src/farmbench/cli.ts run --seed 1
bun src/farmbench/cli.ts run --driver scripted_farm_year --seed 1
```

Observed (verbatim headline values):

```
# noop_loop --seed 1
{"seed":"1","steps":1460,
 "finalHash":"718082a31150592b7f6f3caba4ca4a924242b791e0a9fa72465d54c90ac977c3",
 "navCents":21175513}

# scripted_farm_year --seed 1
"seed": "1"
"finalHash": "d10cbf01e06407c3957c8b45575d39b17004cbd8f334b39138ddfb7c42698e48"
"navCents": 18909506
"profitCents": -7676494
"outcome": "completed"
"harvestedCropLots": 1, "soldCropLots": 1, "cropSaleRevenueCents": 439926
"collectedEggLots": 364, "livestockSalesRevenueCents": 496332
```

1460 steps = 365 days × 4 phases, matching `lat.md/simulation.md#Phase clock` and `DAYS_PER_CROP_YEAR`/`TICKS_PER_CROP_YEAR`.

## Authoritative scoring

`[[src/farmbench/engine/scoring.ts#scoreFarmRun]]` is the live scoring entry for drivers and persistence:

- `src/farmbench/runner/scripted.ts:767` → `scoreFarmRun(run.state, session.run.state)`
- `src/farmbench/persistence/run-store.ts:426` → `scoreFarmRun(openingState, terminalState, outcome)`
- `src/farmbench/season/attempt.ts:521` → `scoreFarmRun(openingState, session.run.state, farmOutcome)`
- `src/farmbench/validity/nightly-harness.ts:195`, `src/farmbench/runner/lifecycle-drivers.ts:1124,1198`, `src/farmbench/runner/personas.ts:388`, `src/farmbench/validity/performance.ts:172,362`

The harness called `scoreFarmRun` directly on a `--seed 1` opening state:

```
LIVE_SCORE outcome=completed profit=0 total=26586000 forced=20625100
```

(same-state scoring shares one fold per basis, so profit is 0; the CLI scripted run supplies a distinct terminal state and reports the -7,676,494c loss.) Both bases are always returned, matching `lat.md/scoring.md#NAV and outcomes`. Bankruptcy overrides a caller-supplied `completed` via `bankruptcyReason` (`scoring.ts:444-445`), so the basis cannot be chosen by the caller.

## Verdict

NAV and outcomes are produced by the authoritative function through live callers, and the fixed seed yields reproducible hashes. Profitability is out of scope and, as documented, negative on seed 1. The score itself does **not** reference the policy hash — see [06-version-binding.md](06-version-binding.md) and finding F6.
