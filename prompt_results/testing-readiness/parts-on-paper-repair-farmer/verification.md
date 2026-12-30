# Verification

Re-derived from the current tree on 2026-12-29 using documentation review, source inspection and a fixed-seed local dispatcher probe. No live model provider was invoked.

## Evidence classes

- `doc-verified` — requirement read in `lat.md` / `README.md`.
- `source-verified` — named implementation inspected in `src/`.
- `runtime-probed` — fixed-seed (`seed 1`) probe script executed; observed values recorded.
- `unverified` — no claim made.

## Source symbol anchors

| Anchor | File present | Symbol present | Exported | Identifier occurrences in `src/` |
|---|---|---|---|---|
| `src/farmbench/engine/shop.ts#openRepairJob` | yes | yes | yes | 3 |
| `src/farmbench/engine/shop.ts#onHandParts` | yes | yes | yes | 3 |
| `src/farmbench/engine/shop.ts#completeRepairJob` | yes | yes | yes | 3 |
| `src/farmbench/engine/machinery.ts#repairQuoteCents` | yes | yes | yes | 12 |
| `src/farmbench/engine/machinery.ts#fullConditionValueCents` | yes | yes | yes | 36 |
| `src/farmbench/engine/upkeep.ts#assetDebtHaircutPct` | yes | yes | yes | 6 |
| `src/farmbench/engine/upkeep.ts#deferUpkeepItem` | yes | yes | yes | 6 |
| `src/farmbench/engine/upkeep.ts#dueWindowOpen` | yes | yes | yes | 4 (all definitions/re-exports/tests; **no engine/tool caller**) |
| `src/farmbench/engine/scoring.ts#scoreFarmRun` | yes | yes | yes | 27 |

Additional symbols inspected:

- `src/farmbench/engine/shop.ts#orderParts`, `#shopFor`, `#pay`
- `src/farmbench/engine/machinery.ts#assetFullConditionValueCents`, `#withRecomputedResale`, `#realisticResaleValueCents`, `#repairValueGainCents`
- `src/farmbench/engine/upkeep.ts#upkeepDebtByCategory`, `#upkeepTimeWeightedDebtPoints`, `#deferredDebtPoints`
- `src/farmbench/engine/finance-upkeep.ts#applyUpkeepDeferredAccrual`
- `src/farmbench/engine/observe.ts#buildObservation`
- `src/farmbench/engine/scoring.ts#collectRawSums`, `#computeNav`
- `src/farmbench/tools/registry/shop.ts#shopToolEntries`
- `src/farmbench/tools/registry/finance.ts` (`defer_upkeep`, `get_upkeep`, `complete_upkeep`)
- `src/farmbench/tools/tool-codes.ts` (result-code inventory)

## lat.md references

| Reference | Resolved |
|---|---|
| `lat.md/machinery-labor.md#Shop, parts and preventive maintenance` | yes |
| `lat.md/machinery-labor.md#Machinery wear` | yes |
| `lat.md/machinery-labor.md#Inputs and upkeep` | yes |
| `lat.md/enterprise-economics.md#Upkeep, insurance, and lending` | yes |
| `lat.md/finance.md#Ledger` | yes |
| `lat.md/scoring.md#NAV and outcomes` | yes |

## Probe execution

Command:

```sh
bun prompt_results/testing-readiness/parts-on-paper-repair-farmer/probes/probe-parts-on-paper.seed1.ts
```

Output: `probes/probe-parts-on-paper.seed1.out` (exit 0).

The probe creates independent `createRun({ seed: '1' })` runs and invokes the fixed-seed local dispatcher (`createSession` / `invokeTool`) only:
`manage_shop`, `defer_upkeep`, `complete_upkeep`, `get_upkeep`, `get_nav_breakdown`; day advances use the canonical `endPhase` (all realism_v1 systems). No provider call is made.

A separate fixed-seed reorder check (`bun /tmp/probe-reorder.ts`, same seed) confirmed that a second `manage_shop order` for `oil_filter` on day 3 (after the first batch arrived) leaves `arrivesDay: 3` and makes the added quantity immediately on-hand (6 available).

## Gaps in this pass

- Only seed 1 was probed; equality across other seeds was not re-run.
- The 30%-capped haircut was verified at the pure-function level (25/300/1000 points) and published in observation; it was not found in NAV at any point.
- No `prior/` or `probes/` pre-existing files were modified; the probe script and output live under `probes/`.
