# Verification — 63 flower-grade-premium farmer

## Commands

```bash
# From repo root; seed is argv[2]
bun prompt_results/agent-sales-readiness-v2/63-flower-grade-premium-farmer/probes/probe-flower-grade-premium.ts 1
bun prompt_results/agent-sales-readiness-v2/63-flower-grade-premium-farmer/probes/probe-flower-grade-premium.ts 2
bun prompt_results/agent-sales-readiness-v2/63-flower-grade-premium-farmer/probes/probe-flower-grade-edges.ts 1
bun prompt_results/agent-sales-readiness-v2/63-flower-grade-premium-farmer/probes/probe-flower-grade-edges.ts 2
```

Each probe calls `createRun({seed})`, installs a real `buildFlowerCoolerStructure`, adds
state-derived flower lots, and invokes handlers through `invokeTool` (no mocks). Outputs
are in `probes/*.output.jsonl`.

## Seed-1 results (seed-2 direction identical)

- `get_quality_schedule`: `{florist_a:0, florist_b:0.08, florist_c:0.22, cull:0.65}`.
- `get_market_channels`: `effectivePremiumPct 9`, `headlinePremiumPct 18`,
  `buyerStanding 50`, `accepted_grades [florist_a, florist_b, florist_c]`,
  `saleUnit bunch`, `capacity 2400`.
- Honest sales (100 bunches):
  - `florist_a` 709 c/bunch, revenue 70900, labour 6000, cash Δ 64900, standing 50→48.
  - `florist_b` 652 c/bunch, revenue 65200, cash Δ 59200.
  - `florist_c` 554 c/bunch, revenue 55400, cash Δ 49400.
- Standing: later `florist_a` at standing 53 → 712 c/bunch, cash Δ 32600.
- Forged: `grade`/`premiumCents` → `OK` at stored `florist_c` (553),
  `ignoredArgs: [grade, premiumCents]`; `priceCentsPerUnit`/`gradeId` → `VALIDATION_ERROR`,
  cash Δ 0.
- Cull: `flower_cull` → `UNSOUND_LOT` (`sample_lot`); `sample_lot` → `UNKNOWN_PROGRAMME`;
  retry `UNSOUND_LOT`. `florist_direct` → `UNACCEPTED_GRADE`, disposal 10 bunches,
  cash Δ −250, no `enablingTool`.
- `settle_florist_demand` on pure `florist_c` 50: revenue 25350, 507 c/bunch (no premium /
  standing / labour; no standing update).
- Booked value: high book 5000 → 656 c/bunch; low book 10 → 657 c/bunch.
- `get_observation`: `sales.saleableLots` has `grade/flowerGrade`, `gradeDiscountRate`;
  `flowerEnterprise.gradeLadder` 0/8/22/65; `enablingTool: 'sell_spot'` on a bunch lot;
  opportunities do not list `sell_direct`.

## Not verified

- 365-day season loop (budget cap). Dispatcher-level day-1 evidence only; see
  `stage-8-settlement-and-evidence.md`.
