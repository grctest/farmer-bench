# Verification

Audit run 2026-12-29 against the current `src/` and `lat.md/` tree. No live
model provider was called. Probes pin `seed = '1'`.

## Evidence classes

| Class | Meaning |
|---|---|
| `source-verified` | file/symbol/line resolved in the current tree, with its live-caller chain |
| `runtime-probed-seed1` | dispatcher call on a fresh `--seed 1` run |
| `time-injected-seed1-state` | seed-1 run state with the clock `day`/`ticks` injected (same seed, no full-year simulation) |
| `committed-reference-artifact` | `docs/reference/scripted-year-baseline.json` |

## Probe inventory

All under `prompt_results/agent-extra-readiness/observability/deadline-horizon-farmer/probes/`:

| Probe | What it exercises | Result |
|---|---|---|
| `probe-01-tool-exposure.seed1.ts` | registry + dispatcher for `get_observation` / `get_upcoming_obligations` | both `ok: true`, 7 deadlines day 1 |
| `probe-02-obligation-source.seed1.ts` | `upcomingObligationItems` via 1/30/365-day horizons | 1 / 1 / 3 items; obligations seam 0 |
| `probe-03-payable-window.seed1.ts` | 3-day vs 60-day vs 14-day cash flow; day 1 & 130 | 7 / 18 deadlines; cashFlow horizon 14 |
| `probe-04-named-deadlines.seed1.ts` | lease + RMA named deadlines at days 1, 124, 125, 130, 185, 190, 200 | 60-day boundary at day 125; dec10 always; overdue lease after 185 |
| `probe-05-deadline-slice.seed1.ts` | `buildObservation` merge vs dispatched `get_observation` | identical ids; 10 short + 7 within 60 + 1 beyond 60 |
| `probe-06-action.seed1.ts` | `give_lease_notice`, `enroll_insurance`, enabling-tool coverage | actions mutate state; lease/generic rows persist |
| `probe-07-feedback.seed1.ts` | live day 1 → day 2 via `end_phase` (Night pass) | lease_rent clears; once-key `settlement:lease-rent:home_place_40:0:1` |
| `probe-08-evidence-and-settlement.seed1.ts` | committed seed-1 artifact + scheduled-payable visibility | seed-1 attempt read; scheduled 20d payables absent from deadlines |
| `probe-09-named-deadline-coherence.seed1.ts` | `file_report(lease_notice)` vs `give_lease_notice` | only the compliance row clears on `file_report` |

Each `.seed1.ts` has a matching `.seed1.out` captured from the run.

## Source anchors

| Symbol | File | Live caller |
|---|---|---|
| `buildObservation` | `src/farmbench/engine/observe.ts:5509` | `tools/registry/observe.ts` `get_observation` |
| `upcomingObligationItems` | `src/farmbench/engine/finance/obligations-night.ts:66` | `observe-views.ts:7848`, `observe-alerts.ts:1040`, `tools/registry/finance.ts:1238/1298`, `farm-plan.ts:187` |
| `NEAR_TERM_DEADLINE_DAYS` | `src/farmbench/engine/observe-views.ts:141` | `observe-views.ts:7691` |
| `NAMED_DEADLINE_HORIZON_DAYS` | `src/farmbench/engine/observe-alerts.ts:362` | `observe-views.ts:7673`, `observe-alerts.ts:1030/1040/1159` |
| `namedDeadlines` | `src/farmbench/engine/observe-alerts.ts:780` | `observe-views.ts:7672` |
| `obligationDeadline` | `src/farmbench/engine/observe-alerts.ts:413` | `observe-views.ts:7686` |
| `scheduledDeadline` | `src/farmbench/engine/observe-alerts.ts:736` | `observe-views.ts:7689` |
| `upcomingNamedDeadlines` | `src/farmbench/tools/registry/finance.ts:257` | `get_upcoming_obligations` (finance.ts:1239) |
| `give_lease_notice` | `src/farmbench/tools/registry/leases.ts:2296` | registry → dispatcher |
| `renewLeasesOnNoticeDay` | `src/farmbench/engine/lease-engine.ts:1625` | lease-year boundary path |
| `billInsurancePremiums` | `src/farmbench/engine/finance/insurance-night.ts:61` | Night finance pass |
| `settleDueForwardContracts` | `src/farmbench/engine/marketing-contracts.ts:973` | `market-system.ts:569` |

No zero-caller helper was found among the deadline helpers named by the docs.

## Anchor checks

- `lat.md/tools.md#Observations` — resolved.
- `lat.md/finance.md#Obligations, tax, and bankruptcy` — resolved.
- All cited source files exist and the named symbols are exported / defined at
  the cited locations.

## Limitation: no full 365-day live dispatcher year

A full 365-day live dispatcher run is infeasible in this environment (~10 s+ per
simulated day → ~1 h for a year). This audit therefore used:

1. a short live dispatcher loop (one real simulated day, day 1 → day 2, in
   `probe-07-feedback.seed1.ts`),
2. deterministic seed-1 dispatcher probes against clock-injected state copies for
   boundary days (124/125/130/185/190/200), and
3. the committed seed-1 reference artifact
   (`docs/reference/scripted-year-baseline.json`) for year-scale end-state
   evidence.

Consequences of the limitation:

- We verified that deadline rows arrive at the correct *documented* horizons
  (3/60/14 days) on real seed-1 state, and that a payable settles and clears in
  a real Night pass.
- We did **not** observe a full season of deadline transitions live; findings
  about post-day-185 lease notice persistence and post-enrollment RMA persistence
  are derived from the live-action probe at day 130 plus the source loop in
  `namedDeadlines` (both agree). The committed reference artifact contains no
  per-day deadline trace.
- The Dec 10 presence at day 1 (284 days out) and the missing severity were
  observed on a fresh seed-1 run (probe-04/05).

