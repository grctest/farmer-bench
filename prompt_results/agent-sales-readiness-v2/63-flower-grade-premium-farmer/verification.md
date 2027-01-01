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

## Post-implementation verification (2026-12-31)

Commands run and results (repo root):

```bash
bun prompt_results/agent-sales-readiness-v2/63-flower-grade-premium-farmer/probes/probe-flower-grade-premium.ts 1
# PASS — see results below

bun prompt_results/agent-sales-readiness-v2/63-flower-grade-premium-farmer/probes/probe-flower-grade-edges.ts 1
# PASS — settle_florist_demand 553 c/bunch (27650/50); cull -> flower_cull OK 159 c/bunch;
#        cull -> florist_direct UNACCEPTED_GRADE with cashDelta 0 and lot intact

bun prompt_results/agent-sales-readiness-v2/63-flower-grade-premium-farmer/probes/probe-flower-grade-edges.ts 2
# PASS — direction identical to seed 1

bun test tests/unit/agent-sales-readiness-v2-flower-grade-premium.test.ts
# PASS — 10 pass, 0 fail (new regression coverage: M4/M3/M5/L1/L2/L3/H1/H2/M1)

bun test tests/unit/agent-sales-readiness-v2-florist-direct.test.ts tests/unit/flowers.test.ts
# PASS — 11 pass, 0 fail

bun test tests/unit/agent-sales-readiness-v2-flower-cull-compost-farmer.test.ts
# PASS — 13 pass, 0 fail

bunx biome check src/farmbench/tools/registry/quotes.ts src/farmbench/engine/market-sale-paths.ts tests/unit/agent-sales-readiness-v2-flower-grade-premium.test.ts
# PASS — no fixes needed

lat check
# exit 1 — 294 pre-existing repo-wide errors; the only hits under the files edited here
# are the pre-existing broken link to MAX_IP_PREMIUM_CENTS_PER_BU on
# lat.md/enterprise-economics.md:43 (unchanged by this pass). None of the newly added
# links/sections produced an error.
```

Additional observations from the seed-1 re-run:

- `get_quality_schedule` crop=cut_flowers returns `enablingTool: 'sell_direct'` and the
  florist ladder `0 / 0.08 / 0.22 / 0.65`; with `lotId` it publishes `flowerQuote`
  (`netQuoteCentsPerUnit 553` for a `florist_c` lot at standing 50).
- `get_observation` exposes `saleableLots[0].enablingTool: 'sell_direct'`,
  `saleChannel: 'florist_direct'` and `netQuoteCentsPerUnit`.
- `sell_direct` on a `cull` lot at `florist_direct` refuses with `UNACCEPTED_GRADE`,
  `suggestedChannel: 'flower_cull'`, cash Δ 0, inventory unchanged.
- `settle_florist_demand` on 50 stored `florist_c` bunches pays 27,650 c (553 c/bunch),
  charges 3,000 c labour, and moves standing 50 → 52.

Known environment note (not caused by this pass): `tests/unit/runner/enh-ignored-args-policy.test.ts`
reported `rows.length 535 !== TOOL_REGISTRY.length 539` because four tools added by
other concurrent work (`get_commit_cursor`, `get_insolvency_status`, `settle_insolvency`,
`settle_energy_contracts`) expose no declared fallback argument keys; none are in this
report's scope.
