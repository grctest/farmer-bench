# Honey farmer — agentic readiness audit (v5)

Fresh current-tree analysis of the **apiary-only** strategy in `prompts/06-honey-farmer.md`, using fixed seed `1`, the public dispatcher, and no live provider. This audit re-statuses v4 after the W1–W4 fixes rather than treating the v4 snapshot as current.

## Verdict

**Not fully functional.** The core loop is reachable and usually mutates real state, but a profitable, trustworthy apiary-only season is blocked by sale-integrity escapes, caller-controlled honey quality, two deterministic state-corruption crashes, unreliable pollination delivery, and dead/mispriced harvest economics.

Open findings: **4 Critical, 10 High, 9 Medium, 3 Low**. Ten prior findings are FIXED; eight are PARTIAL; HF-17 remains still-open. No prior fixed item is classified REGRESSED.

## Scope and method

- Read every non-test Markdown file directly under `lat.md/`, excluding `lat.md/tests/**` and `lat.md/.cache/**`, plus root `README.md`. Did not read `plans/` or `deferred/`.
- Performed original source analysis and seed-1 runtime probing before opening `agent-readiness-v4/honey-farmer/`; consulted v3/v2 afterward for history.
- Used `createRun({seed:'1'})` → `createSession` → `invokeTool`; advanced with `end_phase`/`advance_one_day`. No live model provider was invoked.
- Probes ran under Node 26 with the repository's local compatibility loader because Bun is unavailable. `diff -qr src /tmp/opencode/farmer-bench-runtime/src` was empty, so the temporary runtime copy was byte-identical to current source.
- Probe scripts and raw JSON stayed under `/tmp/opencode`; no source, test, config, or `lat.md/` file was changed.

Evidence labels used below:

- **Runtime-probed** — observed through the public dispatcher or public run APIs on seed `1`.
- **Source-verified** — traced in current source; not necessarily reproduced at runtime.
- **Test-read** — an existing test covers the behavior, but the test could not be executed here because Bun is unavailable.

## What works now

| Area | Current result | Evidence |
|---|---|---|
| Registration | Exactly one `manage_bees` entry; contract actions fan out to `manageApiaryContracts`, all other actions to `manageBees`. | Runtime-probed; `src/farmbench/tools/livestock/apiary.ts:12`, `:30` |
| Establishment | `establish` buys a colony for 25,000¢ and posts balanced cash/apiary entries. `place` is available on a fresh colony. | Runtime-probed; `registry-livestock-bees.ts:92` |
| Stand plans | A fresh reserved colony returns `STAND_PLAN_REQUIRED` with `enablingTool:'manage_bees'` and names `plan_move`. | Runtime-probed; `registry-apiary-upkeep.ts:118` |
| Colony care | Feed, water, treatment, requeening, split, reposition, and upkeep mutate state. Water is now consumed daily and affects health/nectar. | Runtime-probed; `bees.ts:87`, `:948`; W3 test-read |
| Pollination settlement | No-delivery contracts settle as a 25% booking fee and pass the updated invariant instead of crashing. | Runtime-probed; `bees.ts:1336`; `invariants-livestock.ts:471`; W1 test-read |
| Harvest | Evening harvest mints a graded `honey_extracted` lot, charges extraction labor, and records chain-audit rows. | Runtime-probed; `registry-apiary-harvest.ts:31` |
| Observation | `Observation.apiary`, apiary alerts, split readiness, winter risk, buyer standing, smoke, siting, and storage fields reach the agent. | Runtime-probed/source-verified; `observe-views.ts:1450`, `:1780` |
| Standing pricing | Forged preferred counters do not improve sale pricing; sale derives authoritative standing from settled state. | Runtime-probed; `registry-livestock-bees-actions.ts:1374`; `registry-livestock-sales.ts:616` |
| Night/winter | Calibrated winter ration and loss curve run; day-365 Night removes lost colonies and posts a notice. | Runtime-probed/source-verified; `bees.ts:1199`; `calibrated-livestock.ts:313` |

## Seed-1 365-day results

Both runs established six colonies, divested the starting 60-layer flock, bought supplies through `order_input`, watered/feed/treated/requeened through public tools, harvested in Evening, and sold through `sell_product`. One colony was lost over winter; both runs reached year 1 day 1 at tick 1,460 with no harness faults.

| Metric | No contract | No-field fallback booking |
|---|---:|---:|
| Opening NAV | 21,134,000¢ | 21,134,000¢ |
| Terminal NAV | 17,854,716¢ | 17,614,834¢ |
| NAV profit | **−3,279,284¢** | **−3,519,166¢** |
| Ledger revenue | 27,734¢ | 26,683¢ |
| Ledger expense | 919,060¢ | 1,157,852¢ |
| Ledger net | −891,326¢ | −1,131,169¢ |
| Ending cash | 8,956,274¢ | 8,716,734¢ |
| Surviving colonies | 5 | 5 |
| Honey sale revenue | 20,750¢ | 17,885¢ |
| Pollination revenue | 0¢ | 1,814¢ |
| Feed / chemical / labor / veterinary | 17,040 / 4,800 / 27,000 / 9,000¢ | 17,343 / 4,800 / 18,000 / 9,000¢ |
| Residue/foreign-matter fines | 130,000¢ | 377,500¢ |
| Harvests / successful sales | 15 / 15 | 9 / 9 |
| Residue rejections before later retry | 2 | 5 |

The direct apiary subtotal before fixed farm costs and fines is still negative: approximately **−37,090¢** without a contract and **−29,444¢** with the fallback booking. Whole-farm NAV also includes the retained starting fleet/structures, rent, wear, and upkeep, so it is not a pure apiary balance sheet; the ledger result independently confirms that honey plus booking income did not cover feed, treatment, extraction labor, and requeening.

All harvested lots in both full-year runs were `processing`. Seed-1 smoke taint reached 100%, floral purity locked at 80, and the sale path applied grade discounts again. These are local implementation defects, not merely an external calibration gap.

## Focused runtime results

- **Sale escape:** after `sell_product` rejected 3 lb with `HONEY_WITHDRAWAL_ACTIVE`, `trade_with_neighbour` sold the same lot for 1,506¢ during the active withdrawal.
- **Quality override:** a colony at `processing` with 100% smoke taint was harvested using caller moisture/purity/smoke/storage arguments into a **grade-A 1 lb lot worth 500¢**.
- **Extraction:** `extraction {quantityKg:1}` removed 1 kg from the colony and charged 1,800¢, but minted no inventory lot.
- **Oversupply:** `storage` charged 3,000¢ from caller-declared `unsoldLb:1000` while the real lot was 11 lb; no oversupply discount fields were persisted on the lot.
- **Real crop contract:** an early canola stand produced offer `POLL-0-F-001-128-159`; it settled at day 160 as `booking`, `fulfilledColonies:0`, 1,814¢, with `no flowering overlap`, even though the field was mature.
- **Fresh stand plan:** `STAND_PLAN_REQUIRED` correctly named `manage_bees` and `plan_move`.
- **Post-loss ID:** after synthetically removing B-001 and retaining B-002, public `establish` returned OK with a second B-002; the next tick threw `state contains duplicate apiary colony IDs`.
- **Move notices:** two same-day moves for one colony produced duplicate `NOTICE-HIVE-MOVE-B-001-0-2` IDs and the next tick threw `state contains duplicate notice IDs`.

## Prior-status summary

| Prior ID | v5 status | Fresh evidence |
|---|---|---|
| HF-1 schema gaps | PARTIAL | Keys are present, but `action` is only `string`; the schema is a broad generic union and does not enumerate routes. |
| HF-2 stand-plan dead end | FIXED | Fresh reserved colony gets an actionable error; `plan_move` upserts the plan id. |
| HF-3 duplicate input notices | FIXED | Input ETA notices use `uniqueNoticeId`; the new crash is a different hive-move notice path. |
| HF-4 calibration dead code | PARTIAL | Bloom calendar, winter loss/ration, and fee midpoint are live; surplus helper remains dead and bloom is not a global nectar gate. |
| HF-5 no observations/alerts | FIXED | Apiary slice and alerts are present. |
| HF-6 pollination without delivery | PARTIAL | Field seams and delivery checks exist, but projected windows can miss bloom and no-customer fallback bookings still pay. |
| HF-7 watering no-op | FIXED | Water is consumed and changes health/nectar; negative quantities are a new validation gap. |
| HF-8 advisory harvest actions | PARTIAL | Storage/extraction mutate, but extraction destroys honey without a lot; grade/forage remain reads. |
| HF-9 grade/oversupply | PARTIAL | Grade reaches cash; oversupply discount is still dead and carryover is caller-selected. |
| HF-10 self-reported standing | FIXED | Caller cannot improve authoritative sale standing; only self-worsening remains possible. |
| HF-11 misleading reads | FIXED | Quality and inspect expose/filter colony condition. |
| HF-12 channel schema | FIXED | `channel` is exported; apiary-only availability is a separate new defect. |
| HF-13 placement consistency | PARTIAL | Shared placement factor is fixed; reposition drops geography modifiers. |
| HF-14 bees lever truncation | FIXED | Apiary-aware observation/opportunity path is present. |
| HF-15 profitability | PARTIAL | Reference flags are honest, but seed-1 apiary-only years are unprofitable. |
| HF-16 booking invariant crash | FIXED | Runtime settlement passed invariants. |
| HF-17 double grade discount | still-open | Runtime processing lot was discounted at harvest and again at sale. |
| HF-18 treatment guard | FIXED | State-aware for a named/honey-bearing colony; no-honey default selection is a new residual. |
| HF-19 description omissions | PARTIAL | Description still omits multiple routes; folded into HF-1. |

## Document map

| Document | Stage |
|---|---|
| [stage-1-orientation.md](stage-1-orientation.md) | Reads, alerts, discovery, standing, bloom visibility |
| [stage-2-establishment.md](stage-2-establishment.md) | Acquisition, placement, stand plans, siting, IDs |
| [stage-3-colony-management.md](stage-3-colony-management.md) | Care actions, Varroa, winter, moves, capacity |
| [stage-4-pollination.md](stage-4-pollination.md) | Offers, contracts, crop benefit, settlement |
| [stage-5-harvest.md](stage-5-harvest.md) | Harvest, grade, extraction, storage, forage, standing |
| [stage-6-sale-and-profit.md](stage-6-sale-and-profit.md) | Cash, channels, safety, oversupply, 365-day economics |
| [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked exact fixes and full prior-status table |

## Verification blockers

- `bun test ...` could not run: `bun: command not found`. Relevant existing suites were read instead, including `tests/unit/w1-honey-pollination.test.ts`, `tests/unit/w3-apiary.test.ts`, `tests/unit/runner/apiary-tools.test.ts`, `tests/unit/runner/apiary-contract-tools.test.ts`, and `tests/unit/engine/apiary-hive-management.test.ts`.
- Full typecheck was blocked by workspace `EIO` errors and the temporary copy's missing Bun/Node type packages; no type diagnostic was treated as a code failure. Native Biome checked the 11 relevant apiary/sale files with **0 errors and 5 existing warnings**.
- `lat check` could not complete: the tool returned a generic failure and the CLI is not installed (`lat: command not found`). No `lat.md/` files were changed.
- No live provider was authorized or used.
- The 365-day driver is a deterministic audit harness, not a canonical AI evaluation or an externally calibrated apiary reference driver.
- Full-year economics retain the canonical opening farm's non-apiary assets and lease. A future sanctioned apiary driver should explicitly liquidate or allocate those assets before publishing a persona profitability band.
