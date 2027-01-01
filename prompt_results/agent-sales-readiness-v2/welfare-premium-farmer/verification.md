# Verification — welfare-premium-farmer

Re-derived 2027-01-01 against the current tree. Original audit evidence in
[findings-and-fixes.md](findings-and-fixes.md) is unchanged; this file records
the post-implementation checks.

## Source anchors (re-checked)

| anchor | status |
|---|---|
| `src/farmbench/engine/livestock-welfare.ts#WELFARE_MINIMUM_STANDARD` | `50` |
| `src/farmbench/engine/livestock-welfare.ts#WELFARE_PREMIUM_FLOOR` | `60` |
| `src/farmbench/engine/livestock-welfare.ts#WELFARE_MAX_PREMIUM` | `0.12` |
| `src/farmbench/engine/livestock-welfare.ts#welfarePremiumMultiplier` | below 50: `0.85 + score/50*0.12`; ≥60: `1 + share*0.12` |
| `src/farmbench/engine/observe-alerts.ts` per-herd `welfare` | publishes `premiumFloor` + `minimumStandard` + `premiumMultiplier` + components |
| `src/farmbench/tools/registry/foundation.ts#herdStatus` | publishes `premiumFloor` + `minimumStandard` beside the welfare block |
| `src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct` | publishes `welfareBand`, `welfareMeetsMinimumStandard`, `welfareDiscountPct` |
| `src/farmbench/tools/livestock/registry-livestock.ts` live sale | publishes the same band/discount fields |
| `src/farmbench/tools/livestock/registry-livestock-depth.ts` auction + `processor_delivery` | publishes the same band/discount fields |
| `src/farmbench/tools/registry/markets.ts` `send_to_processing` | publishes `welfareBand`, `welfareMeetsMinimumStandard` |

## Commands run

| Command | Result |
|---|---|
| `bun test tests/unit/engine/sales-readiness-v2-welfare-premium-farmer.test.ts` | **3 pass, 0 fail** — F1 thresholds on observation + herd status; score 80 sale `revenueCents 339` / `welfareMultiplier 1.06` vs score 40 sale `revenueCents 303` / `0.946` / `welfareDiscountPct 5.4`; processor accepts 80, refuses 40 with `DELIVERY_REJECTED` `welfare below processor floor` |
| `bun test tests/unit/engine/agent-sales-readiness-v2-welfare-premium.test.ts` | **15 pass, 0 fail** — the 24-welfare-premium regression suite (below-50 band, stale bedding, herd welfare block, saleable-lot quotes, refusal codes, transport code, feed hint) |
| `bun /tmp/probe-band.ts` (ad-hoc seed fixture) | scores `80`/`40`; high sale `1.06`/`339c`/`good`; low sale `0.946`/`303c`/`poor`/discount `5.4`; processor high `OK` (`priceMultiplier 1.06`), low `DELIVERY_REJECTED` `welfare below processor floor` |
| `bun /tmp/probe-live-sell.ts` | `manage_livestock action=sell` at score 40 returns `welfareBand: "poor"`, `welfareDiscountPct: 5.4`, `welfareMeetsMinimumStandard: false` |
| `bunx biome check --write tests/unit/engine/sales-readiness-v2-welfare-premium-farmer.test.ts` | clean (fixed formatting) |
| `bunx biome check <8 touched files>` | new test clean; 19 pre-existing lint warnings plus 1 pre-existing `markets.ts:757` format error unrelated to these edits |
| `bunx tsc --noEmit -p tsconfig.scoped.json` (includes `observe.ts`) | **environment-limited** — killed by `timeout 90` (exit 124) before any diagnostics; no scoped fast type check available, so the type additions were verified by test execution |

No full-suite run, no golden/reference regeneration.

## Incidental fix discovered during verification

`src/farmbench/engine/observe.ts` called `gridLiveChecksum` without importing
it; `get_observation` returned `HARNESS_ERROR: gridLiveChecksum is not defined`
until the import from `./spatial/grid-tick.ts` was restored. This unblocked
observation-level verification and restored the 24-report suite to green.
