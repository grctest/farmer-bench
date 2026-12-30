# 05 — Capped settlement

Stage: trace `cappedAncillaryIncomeCents`; does a capped-but-accepted call still post real cash/receivables rather than zero or a notice?

## Contract

`lat.md/enterprise-economics.md#Ancillary income`: "a capped or loss-making job still posts the real cash movement and returns `OK`, with the capped amount reported in `data` rather than as a failure that would roll the posting back." The settlement authority is `src/farmbench/engine/ancillary-income.ts#cappedAncillaryIncomeCents`, and the ledger posting is `src/farmbench/engine/ledger.ts#postLedgerEntry`.

## What works

- `cappedAncillaryIncomeCents` is live in `record_ancillary_income` (`registry/finance.ts:3189`) and `hostAgritourism` (`diversified-enterprises.ts:704`) (`source-verified`).
- On a capped wage call (seed 1, morning, 8 h × 2000 = 16,000 gross): response `OK`, `recordedCents: 6000`, `cappedCents: 10000`, `netCents: 6000`, and `finance.cashCents` moved `10,000,000 → 10,006,000` (`runtime-probed`). One balanced ledger posting was written (`Record ancillary custom work`: cash debit 6000 / custom_work credit 6000).
- On a capped custom-work call (posted offer `job-1`, 2 units × 4000 = 8000 gross, completed harvest work order bound to a machine): `OK`, `recordedCents: 6000`, `cappedCents: 2000`, cash `10,000,000 → 10,006,000` (`runtime-probed`).
- On a capped `accept_custom_job` (seed-1 mature-corn field, `neighbour:neighbour-hansen:custom_harvest:0`, 8000 gross): `OK`, `revenueCents: 6000`, `grossCents: 8000`, `cappedCents: 2000`, `netCents: 6000`; the ancillary seam recorded `incomeCents: 6000`, `recordedThisPhaseCents: 6000` (`runtime-probed`). The crew-cost cash leg is separate and posts too.
- Second and later calls in the same phase return `OK` with `recordedCents: 0`, `netCents: 0`, and no ledger posting; the income stays at the cap (`runtime-probed`).
- The committed seed-1 mechanic scenario `custom_hire` records a 10,000-cent morning wage, caps it at 6,000, reports `targetValueFlowCents: 6000` and `ledgerBalanced: true` (`artifact` + `runtime-probed` reproduction).

## What is broken or missing

1. **No separate receivable leg.** Capped ancillary income settles straight to cash, never `accounts_receivable`; that matches the doc's "real cash movement", but a capped-but-unpaid job has no receivable path even for late liabilities (late liability uses `accounts_payable` through `postCustomWorkLateLiability` in `src/farmbench/engine/finance.ts`). This is a design choice, not a failure.
2. **The pre-call `remainingPhaseCapCents` readout** (see 04/ F2) can mislead the agent into believing the capped call left headroom. The cash posting itself is correct.
3. **Zero-income capped calls do not update `extendedSystems.ancillary`.** The early return when `recordedCents === 0 && costCents === 0 && liabilityCents === 0` leaves `capDay`/`capPhase` stale; because `seasonIncomeCents` is still `>= cap`, later calls stay blocked, so this is benign, but the persisted `capDay` no longer reflects the last attempt (minor).

## Fix

- Fix the remaining-phase readout (04).
- Optional: stamp `capDay/capPhase` on blocked calls so the persisted seam reflects the last blocked attempt.
- No change needed to the cash posting; it is balanced and visible.

## Evidence

- `runtime-probed`: wage call — `OK`, `recordedCents: 6000`, `cappedCents: 10000`, cash +6000, ledger posting `[cash debit 6000, custom_work credit 6000]`.
- `runtime-probed`: posted custom-work — `OK`, `grossCents: 8000`, `recordedCents: 6000`, cash +6000.
- `runtime-probed`: `accept_custom_job` — `OK`, `revenueCents: 6000` of `grossCents: 8000`, ancillary `incomeCents: 6000`.
- `artifact`: `docs/reference/scripted-year-baseline.json` → `mechanicScenarios[custom_hire]` → `targetValueFlowCents: 6000`, `ledgerBalanced: true`.
