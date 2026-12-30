# 08 Evidence and settlement — what the fixed-seed year can and cannot show

**Verdict:** purchases settle and capacity rebinds in short fixed-seed probes; the committed 365-day seed-1 artifact does not exercise any capacity purchase and is loss-making, so the year-scale capacity-rebind claim is unverified.

**Evidence:** `source-verified`, `artifact` (`docs/reference/scripted-year-baseline.json`), `runtime-probed` (`probe-01`–`probe-04`).

## Settlement of purchases and work

- `buy_machine` posts the purchase cost through the ledger and updates cash (`registry/machinery.ts`, `buyMachine` / accounting helpers); used purchases arrive the same tick (`leadTimeDays: 0`), new purchases carry catalog lead time. Probe 01 confirms `TIER_NOT_QUALIFIED` before an `equipment_training` cert and `OK` after.
- `hire_worker` posts the hiring cost (5,000¢ base, surge-adjusted) and creates an employed worker with onboarding ramp (`registry/labor.ts`); probe 01 shows `hiringCostCents: 6856`, `onboardingDays: 16` for the seed-1 candidate.
- Work-order progress lands through the scheduler: `createSchedulerSystem` posts fuel and wear costs and advances `progressPct`; probe 02 shows both expanded orders at ~72% after a single `end_phase` with their bound machines.

## Year-scale evidence

The only committed seed-1 full-year artifact is `docs/reference/scripted-year-baseline.json`:

```json
{
  "seed": "1",
  "outcome": "completed",
  "openingNavCents": 35110638,
  "terminalNavCents": 12064668,
  "profitCents": -23045970,
  "profitable": false,
  "harvestedCropLots": 0,
  "finalHash": "362bcd64b31672354e15986e0eb9c3175c85822699d9b6d0037e6da815df8c8b"
}
```

Two facts limit its usefulness for this lens:

1. The scripted driver (`src/farmbench/runner/scripted.ts#runScriptedFarmYears` and `runner/lifecycle-drivers.ts`) does not call `hire_worker`, `buy_machine`, `lease_machine`, or `get_action_capacity`. `rg` over `src/farmbench/runner/` finds no capacity purchase or capacity read. The reference year therefore cannot demonstrate capacity rebinding or throughput uplift.
2. The seed-1 year ends with a 23,045,970¢ loss and zero harvested crop lots. Whether that reflects an unprofitable benchmark design or an incomplete scripted plan, it does not evidence a profitable 365-day season in which capacity investment pays for itself.

A live 365-day dispatcher year was not run in this audit for cost reasons (~10 s+ per simulated day); this limitation is recorded in [verification.md](verification.md).

## Evidence map

| Claim | Evidence |
|---|---|
| `capacityResourcesForState` is live, not cached | `source-verified` (`capacity.ts:350-425`, `scheduler/index.ts:2309-2323`) + `probe-01`/`probe-03` |
| `phaseCapacity` tracks resource counts | `source-verified` (`capacity.ts:470-518`) + `probe-01`/`probe-03` |
| Buying/hiring mutates state and raises capacity | `probe-01`, `probe-02`, `probe-03` |
| Rebinding raises same-window dispatch | `probe-02` (1 → 2 orders; 72.1%/72.3% progress) |
| Defaults are fallback only | `probe-01` base-override (9/9/9 → 1/10/1) |
| Observation/action drift | `probe-01` (10 vs 11 after yard-only purchase) |
| No governing-constraint surface | `probe-04` keys + `rg` (only `capacity.ts`) |
| Winter lay-up zeroes idle capacity | `probe-03` (day-2 morning `machines: 0`) |
| Year-scale capacity purchase | **missing** — artifact has no purchase path and is loss-making |

## Fixes

- Add a committed fixed-seed capacity-expansion scenario to the reference suite (buy a used implement/tractor, hire and qualify a hand, run a fixed window) and publish the dispatch/progress delta beside the reference attempts.
- At minimum, add a deterministic reduced-horizon (e.g. 30-day) capacity-expansion reference that proves throughput uplift and settlement at a scale runnable in CI.
- Correct `lat.md/scheduler.md:49` ("floor/fallback") and wire `capacityTruthView` so the year-scale claim is backed by an observable constraint.
