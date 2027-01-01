# Verification — anchors, contracts, and probe transcript

Re-derived 2026-12-29 for `prompts/sales-prompts/24-welfare-premium-farmer.md`.

## Evidence classes

- `source-verified` — file/symbol resolved and its live-caller chain read in the
  current tree.
- `runtime-probed` — a fixed-seed (`--seed 1`) `createRun` + `createSession` +
  `invokeTool` dispatcher run, output recorded under `probes/`.

Every finding in [findings-and-fixes.md](findings-and-fixes.md) cites at least
one of the two.

## Prompt anchor verification

| anchor | file exists | symbol exists | live callers |
|---|---|---|---|
| `src/farmbench/engine/livestock-welfare.ts#welfarePremiumMultiplier` | yes (line 74) | exported | `registry-livestock-sales.ts:1195`, `registry-livestock.ts:2845`, `registry-livestock-depth.ts:412,779,905`, `markets.ts:2507`, `livestock-processing.ts:1056,1180`, `observe-alerts.ts:5061` |
| `src/farmbench/engine/livestock-welfare.ts#WELFARE_MINIMUM_STANDARD` | yes (line 21) | exported | `livestock-processing.ts:521,951`; `livestock-health.ts:442,497,524`; `registry-livestock-depth.ts:605,613`; `livestock-welfare.ts:76,212`; `observe-views.ts:1430`; `certifications.ts:484` (via `farmMeetsWelfareStandard`) |
| `src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct` | yes (line 481) | exported | `markets.ts:1537` (`sell_product`), `market-channels.ts:1119` (`sell_direct`) |
| `src/farmbench/engine/livestock-processing.ts#processorDeliveryAcceptance` | yes (line 1006) | exported | `markets.ts:2233` (`send_to_processing`), `registry-livestock-depth.ts:677` (`processor_delivery`) |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | exported | observation view (`observe-views.ts:8830`) |
| `src/farmbench/tools/input-schema-fallbacks.*` | yes (`input-schema-fallbacks.ts` + `.json`) | n/a | tool schema assembly |

Additional symbols named by the docs and verified:

| symbol | file | status |
|---|---|---|
| `welfareBand` | `livestock-welfare.ts:64` | live (`herdWelfare`, `observe-alerts.ts`) |
| `herdWelfare` / `welfareIndex` | `livestock-welfare.ts:93` | live (sale paths, observation, certification) |
| `farmWelfare` / `farmMeetsWelfareStandard` | `livestock-welfare.ts:240,283` | live (observation, `certifications.ts:484`, `registry-livestock-depth.ts:604`) |
| `recordWelfareViolation` | `livestock-welfare.ts:294` | live (`registry-livestock.ts:2978`, `registry-livestock-depth.ts:750`, `animal-care.ts:1113`) |
| `transportWelfare` | `livestock-welfare.ts:328` | live (`processorTransportSettlement`, `sellLivestock`) |
| `processorTransportSettlement` | `livestock-processing.ts:1160` | live (`markets.ts:2280`, `registry-livestock-depth.ts:742`) |
| `meatChickenGrade` | `livestock-processing.ts:932` | live (sale/processing paths) |
| `processorPickupRisk` / `processorPickupOutcome` | `livestock-health.ts:428,476` | live (`foundation.ts:391`, `livestock.ts:714`) |
| `careStatus` / `recordCareTask` | `care.ts:392,515` | live (`herdWelfare`, tool writers) |
| `welfareCertificationView` | `observe-views.ts:1392` | live (`observe-views.ts:7970/8830`) |
| `WELFARE_PREMIUM_FLOOR` / `WELFARE_MAX_PREMIUM` | `livestock-welfare.ts:24,27` | live (`welfarePremiumMultiplier`, observation) |

## lat.md references checked

- `lat.md/livestock.md` — Herds, detail, dairy and processing.
- `lat.md/livestock-systems.md#Welfare and husbandry` (and Movement, processing).
- `lat.md/compliance-trade.md` — welfare standards enforcement on delivery,
  certification readiness.
- `lat.md/community-welfare.md#Animal care` — care tasks, intervals, welfare input.

The following are documented behaviour and match the probe:

- The 50 score is the processor floor; non-processor outlets discount instead.
- Welfare is a derived index and feeds both the buyer premium and violations.
- Care ledgers feed welfare without changing the base catalog market math.

## Runtime probe

Command (Bun 1.5.0, seed 1):

```
bun prompt_results/agent-sales-readiness-v2/24-welfare-premium-farmer/probes/probe-welfare-premium-season.ts <ARM>
```

Probe source: `probes/probe-welfare-premium-season.ts`.
Arms output: `probes/probe-welfare-premium-season.arms.jsonl`.
Season output: `probes/probe-welfare-premium-season.season.jsonl`.

Arms and recorded results:

| arm | result |
|---|---|
| `OBSERVE` | `welfareCertification` present: minimum 50, floor 65, herd score 80, multiplier 1.034; `get_herd_status` lacks welfare |
| `CARE` | score 80 → 87, multiplier 1.034 → 1.05, care 7 → 10, bedding 6 → 10; cash −20,000c |
| `SELL_HIGH` | 12 eggs: `welfareScore 87, welfareMultiplier 1.05, revenue 336, net 335, cash +335` |
| `SELL_LOW` | 12 eggs: `welfareScore 43, welfareMultiplier 0.986, revenue 316, net 315, cash +315` |
| `PROCESSOR_HIGH` | accepted, `priceMultiplier 1.05`, payout 1528 vs 1500 base, standing 50 → 52, head 60 → 50 |
| `PROCESSOR_LOW` | `DELIVERY_REJECTED` "welfare below processor floor", head/cash unchanged |
| `PROCESSOR_DELIVERY` | undocumented action: low → `DELIVERY_REJECTED` (minimum 50), high → `OK` 1.05 |
| `CALLER_PRICE` | `priceCentsPerUnit` → `INVALID_SALE`; grade/buyerStanding/price/weight/transport ignored |
| `CONTAMINATED` | quarantined egg lot → `sell_product` returns `HARNESS_ERROR ... unregistered result code LOT_QUARANTINED`; `dispose_contaminated_eggs` → `OK` (−2,500c) clears the lot |
| `SEASON` | 365 days, daily care, contaminated-lot disposal, egg sales and a day-200–205 neglect window — 136 sales, 4,980c premium on 121,766c revenue, welfare 76–87, flock 60 → 0 head (see [08-settlement-and-evidence.md](08-settlement-and-evidence.md)) |
| `SEASON` raw pass (`probes/probe-welfare-premium-season.season-rawpass.jsonl`) | pre-fix loop using `endPhase` directly; desynced the session round budget, hit `PHASE_NOT_ALLOWED` and the `LOT_QUARANTINED` harness error; retained as the reproduction of finding H-2 |
| `probe-winter-water.ts` (`none` / `thaw`) | 16-day seed-1 daily care holds health 100 and welfare 87; no freeze/thaw needed in the opening period |

### Probe preconditions (documented, not part of the lens)

- `SELL_LOW`, `PROCESSOR_LOW` and `PROCESSOR_DELIVERY` patch `H-001` to a
  below-50 state (1400 head vs the 1500 cap, health 40, stale care ledger, day
  20) so the sale path is exercised on real below-threshold state.
- `SELL_HIGH` / `SELL_LOW` / `SEASON` add extra `layer-ration` inventory so the
  probe does not detour into feed procurement.
- Seeds are reached with real `endPhase` ticks; all tool calls after the patch
  are real dispatcher work on unchanged engine code.

---

## Post-implementation verification (2026-12-30)

Commands run against the implemented code (narrow checks only):

| Command | Result |
|---|---|
| `bun test tests/unit/engine/agent-sales-readiness-v2-welfare-premium.test.ts` | **15 pass, 0 fail** — covers H-1, M-3, H-2, M-1, L-1, L-2, L-3, L-4, L-5, M-4 |
| `bun test tests/unit/w2-processing.test.ts tests/unit/egg-sales-readiness-v2.test.ts` | **24 pass, 0 fail** |
| `bun test tests/unit/engine/p0-livestock-integrity.test.ts tests/care-welfare-evidence.test.ts` | **20 pass, 1 fail** — the failure (`milk cold chain is state-derived…` expected `COOLER_FAILURE`, got `OK`) is in the unrelated milk cold-chain path changed by concurrent tree work, not in a file touched here |
| `bunx biome check <touched files>` | new test file clean; pre-existing warnings/errors in shared files from concurrent edits remain |
| `lat check` | 256 pre-existing repo-wide errors; none in the sections edited here |
| `bun prompt_results/.../probe-welfare-premium-season.ts OBSERVE` | `getHerdStatusHasWelfare: true` (M-1 fixed); welfareCertification still 50/65 |
| `bun prompt_results/.../probe-welfare-premium-season.ts SELL_LOW` | herd score 40 (down from 43 because stale bedding now scores 0), `premiumMultiplier 0.946` (H-1/M-3 fixed). The probe's sale call is rejected by a new unrelated `INVARIANT_VIOLATION: herd H-001 head must equal the living individual rows` introduced elsewhere in the tree by the probe's head=1400 precondition patch |
| `bun prompt_results/.../probe-welfare-premium-season.ts SELL_HIGH` | score 87, `premiumMultiplier 1.05`; egg collection returned `INSUFFICIENT_INVENTORY` because the probe's tick loop did not accrue product units under concurrent tree changes |
| `bun prompt_results/.../probe-welfare-premium-season.ts SELL_HIGH`/`OBSERVE` | `sellLivestockProduct` settlement below standard verified directly in the new unit test (score 40 → multiplier 0.946, revenue < 320) |

The original probe evidence files under `probes/` were left untouched.
