# 8. Evidence and settlement

**Question:** does a fixed-seed 365-day year produce observable evidence that the lifecycle holds, or is it cosmetic?

## What exists

- **Committed 365-day reference artifact** — `docs/reference/scripted-year-baseline.json`:
  - `days: 365`, `years: 1`, `allFields: true`, driver `scripted_farm_year`, seeds `1, 2, 3`.
  - Seed 1: `outcome: "completed"`, `openingNavCents: 35110638`, `terminalNavCents: 12064668`, `profitCents: -23045970`, `finalHash: "362bcd64…"`.
  - The driver (`src/farmbench/runner/lifecycle-drivers.ts:1490-1500`) calls `activate_work_order` and the crop-work tools through the dispatcher on every day loop, so it does exercise the lifecycle at year scale.
- **Repo lifecycle tests** — `tests/unit/engine/work-order-lifecycle-property.test.ts` (command-stream and tick-effect properties) and `tests/unit/engine/work-orders.test.ts` both pass in this audit.
- **Committed deterministic golden** — `tests/golden/noop-run.test.ts` (24 ticks, seed `'1'`). On this tree it **fails** (expected `b4a67a86…`, received `052868c4…`) — a pre-existing drift, not caused by this audit and unrelated to the work-order lifecycle.
- **No committed per-order lifecycle artifact** — the reference artifact records outcome/NAV/hash only; it contains no work-order status counts, transition log or illegal-transition attempt evidence.

## What the live probes add (`--seed 1`, short horizon)

- `probe-lifecycle.seed1.ts` walks `proposed → active → paused_operator → active → complete`, then attacks the terminal order; every refusal is a domain code with `stateUnchanged: true` and `harnessErrorsRecorded: 0`.
- `probe-vocabulary.seed1.ts` re-derives the whole transition matrix from the exported helpers and proves the `TypeError → HARNESS_ERROR` seam.
- `probe-settlement.seed1.ts` proves exactly-once settlement across four further phase transitions and that terminal orders are filtered from `get_observation` but still in `get_work_orders`.

## Year-scale limitation

A live 365-day dispatcher year costs ≈10 s per simulated day in this environment (≈1 h per seed before tool rounds), so it was **not** run. The seed-1 probe horizon is one simulated day plus a few phases. Year-scale evidence is therefore the committed reference artifact above, which is indirect: it proves the loop runs a year without a harness fault, not that every transition edge held or that terminal orders were never rebound over that year.

## Verdict

**Evidence exists but is coarse.** The 365-day artifact proves a real year-scale lifecycle ran to `completed`; the fixed-seed probes prove the narrow transition/immutability contract at day scale; neither produces per-order lifecycle telemetry from which an auditor can confirm the contract held across the whole year. The lifecycle is live, not cosmetic — but the year-scale evidence is narrower than the claim.

## Fixes

- Add bounded work-order lifecycle counters to the reference runner/report (orders completed, cancelled, failed, illegal transitions refused, terminal rebinding refused) so the committed artifact carries the lifecycle evidence itself.
- Re-baseline or investigate the stale `tests/golden/noop-run.test.ts` hash so committed deterministic replay can be trusted as an evidence class again.

