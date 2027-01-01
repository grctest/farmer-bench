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

## Post-fix verification (2026-12-31)

The 2026-12-29 sections above are the original audit evidence and remain accurate for that revision. The `dueWindowOpen`-dead, haircut-not-in-NAV, unregistered-code and reorder findings have since been fixed; the following commands were run against the fixed tree.

| Command | Result |
|---|---|
| `bun test tests/unit/engine/upkeep.test.ts` | 7 pass, 0 fail (includes `defer_upkeep refuses work outside its due window`, `deferred upkeep accrues nothing while its due window is open`) |
| `bun test tests/unit/engine/scoring-asset-haircut.test.ts` | 2 pass, 0 fail (machinery/structures buckets drop by `assetDebtHaircutPct`; `get_upkeep` discloses it; `complete_upkeep` recovers the base) |
| `bun test tests/unit/engine/shop.test.ts` | 7 pass, 0 fail (reorder lead time, express/kind, clean `JOB_ALREADY_OPEN` rejection at the dispatcher) |
| `bun prompt_results/testing-readiness/parts-on-paper-repair-farmer/probes/probe-parts-on-paper.fixed.seed1.ts` | exit 0; matches stored `probes/probe-parts-on-paper.fixed.seed1.out` |
| `bunx tsc --noEmit -p tsconfig.parts-check.json` | exit 0 (scoped to the touched engine/tool/test files) |
| `bunx biome check <touched files>` | exit 0; 5 pre-existing `noShadow` warnings, none in changed lines |

### Fixed-seed probe results (`probes/probe-parts-on-paper.fixed.seed1.out`)

| Check | Observation |
|---|---|
| Out-of-window `defer_upkeep` (`dueStartDay: 200` on day 1) | refused `DUE_WINDOW_CLOSED`; cash unchanged |
| In-window `defer_upkeep` (`dueStartDay: 1, dueEndDay: 1`, 25 points) | accepted; NAV 22,151,886c → 21,782,582c (-369,304c); machinery 5,130,000c → 5,001,750c; structures 9,659,882c → 9,418,385c |
| `get_upkeep` after deferral | `debtPoints: 25`, `assetHaircutPct: 0.025` (field now present) |
| Accrual while window open (day 1 night) | no accrual; first posting (`Upkeep deferred accrual`) occurs after the window closes |
| Reorder of an arrived part on day 3 | `lineAfterReorder: { quantity: 6, arrivesDay: 5, deliveredQuantity: 1 }`; `onHandAfterReorder: 1` (lead time preserved) |
| Second `manage_shop open` for the same machine | `rejected` / `JOB_ALREADY_OPEN` (no longer `HARNESS_ERROR`), cash unchanged |
| Completion | `OK` after downtime |

### Superseded gaps from the original pass

- "The 30%-capped haircut ... was not found in NAV at any point" — **superseded**: the haircut now reaches machinery/structures NAV (see `scoring.ts#collectRawSums`, `SCORING_POLICY_VERSION` v6).
- "`dueWindowOpen` has no caller" — **superseded**: `deferUpkeepItem`, `upkeepDebtByCategory`, `upkeepTimeWeightedDebtPoints` and `defer_upkeep` all consult it.
- "a second `manage_shop order` ... leaves `arrivesDay: 3` and makes the added quantity immediately on-hand (6 available)" — **superseded**: reorder now restamps `arrivesDay` and keeps only `deliveredQuantity` on hand.

### Remaining environment-limited item

- Only `seed 1` was probed; cross-seed equality was not re-run.
- `docs/reference/tools/*.json` (generated by `scripts/docs_tools.ts`) was not regenerated; the `manage_shop` input schema there predates `express`/`kind`. Refresh via `bun run docs:tools` when convenient.
- `SCORING_POLICY_VERSION` moved to `farmbench-scoring-v6`; sealed v5 golden/reference comparisons are intentionally not comparable when deferred upkeep exists (golden artifacts were not regenerated).

### Adjacent upkeep test file (pre-existing failure, out of scope)

`bun test tests/unit/engine/chunk-t8-upkeep.test.ts` was also run because it exercises the touched `get_upkeep` tool and Night accrual:

- `get_upkeep keeps the reserve proxy and adds zero-debt observer fields` — **made to pass** after updating the stale exact-shape assertion to accept the new additive `debtPoints`/`assetHaircutPct` fields (F2).
- `realism Night with deferred debt posts the daily accrual + notice` — **still fails, pre-existing and unrelated**: `applyUpkeepDeferredAccrual` is called unconditionally from `obligations-night.ts#upkeepReserveNight` in both standard and realism states, so the test's standard-vs-realism balance delta is `0` rather than `200` regardless of the F1–F6 changes. Left untouched as an unrelated broken test.
