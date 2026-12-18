# Stage 2: Acquisition and distinctness

**Stage verdict: Partially functional** — evidence class **source-verified**; price arithmetic is **source-derived** over catalog/engine constants. No runtime probe was performed.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | `buy_machine` (order 44), `lease_machine` (68), `sell_machine` (45) — one registry entry each |
| Reachable | PASS | Phase `M/A/E`; catalog supplied by invoke context; 10,000,000c opening cash covers 150,000c |
| Executed | PASS | Handlers resolve catalog row, price from catalog, mint a distinct machine record once per id |
| Effective | PARTIAL | New/used/lease prices are catalog-driven; used NAV basis stacks three discounts on the published used price (finding) |
| Observable and recoverable | PASS | `UNKNOWN_EQUIPMENT`, `USED_UNAVAILABLE`, `LEASE_UNAVAILABLE`, `INSUFFICIENT_CASH`, `DUPLICATE_EQUIPMENT`, `LEAD_TIME_EXCEEDS_HORIZON` all non-destructive |
| Settled and durable | PASS | Ledger debit `equipment`/credit `cash` once per order; `assertStateInvariants` runs after invoke |
| Repeatable and economical | NOT VERIFIED | Used-purchase NAV arithmetic is source-derived; no profitable seed run |

## Complete trace

- **Public tool/action & schema:** `buy_machine` (`machinery`, order 44, phase `M/A/E`, generated schema with `equipmentId`, `used`, `recommendationId`, options; `src/farmbench/tools/input-schema-fallbacks.ts#DEALER_HANDLER_ARG_KEYS` at 1367–1373); `lease_machine` (order 68); `sell_machine` (order 45).
- **Registration & availability predicate:** unique names in `TOOL_REGISTRY`; `providerVisibleTools`/`availableToolsForState` admit them; machinery is not in `LIVESTOCK_ONLY_TOOLS`.
- **Handler:** `src/farmbench/tools/registry/machinery.ts#machineryToolEntries` — used price at 869–876, cost at 890–892, id minting at 905–921, used basis at 1162–1196, lease at 1716–1871.
- **Engine mutation:** `src/farmbench/engine/equipment-acquisition.ts#buyMachine` (48–75), `#leaseMachineCostCents` (102–107), `#sellMachine` (78–99); `src/farmbench/engine/machinery.ts#realisticResaleValueCents` (580–595), `#withRecomputedResale` (561).
- **Scheduler/Night caller:** acquisition is synchronous; no Night system required. Lease payments are scheduled at 30-day intervals (1836–1852).
- **Persisted state & invariants:** machine record fields `equipmentId`, `purchaseCostCents`, `condition`, `engineHours`, `lastServiceEngineHours`, `fullConditionValueCents`, `resaleValueCents`, `leased`, `leaseExpiry*`; ledger posted through `applyEffects`; invariant check at `src/farmbench/runner/dispatcher.ts#invokeToolCore` line 1620.
- **Observation/alert:** `get_machinery_status` row (691–822); `enablingTool: 'sell_machine'` on duplicate-equipment refusal (967).
- **Ledger/NAV settlement:** buy posts `equipment` debit / `cash` credit (1250–1267); lease posts `rent`/`cash` (1814–1831); NAV machinery bucket per machine (`src/farmbench/engine/scoring.ts#computeNav`, 780–781).
- **Exact source symbols:** as listed above; `src/farmbench/engine/machinery.ts#USED_MACHINE_CONDITION` (654 = 58), `#USED_MACHINE_SALE_HAIRCUT_PCT` (1897 = 0.25); `src/farmbench/engine/transaction-friction.ts#appraisalResaleCents` (122–137).

## Entity-specific checks (prompt section 3, stage 2)

- **Published prices, source-verified/committed-artifact:** catalog row 455–457 — `purchase_price_cents: 150000`, `used_price_cents: 75000`, `lease_cents_per_month: 4000`. `buy_machine` uses `used ? usedPrice : purchase_price_cents` (890–892); `lease_machine` uses `leaseMachineCostCents(baseMonthlyCents, 1)` (1742–1745) and schedules 11 more payments of 4,000c. No caller price argument is read.
- **Used mint, source-verified:** new units mint condition 100 / 0 h / resale = cost; used units mint condition `USED_MACHINE_CONDITION = 58`, `engineHours = 2000`, `lastServiceEngineHours = 2000`, `fullConditionValueCents = purchase_price_cents (150000)`, `resaleValueCents = realisticResaleValueCents(...)` (1162–1196).
- **Not a free label on the base loader:** machine ids come only from `nextMachineId(state)` (906); a caller `machineId` is echoed in `ignoredArgs` (912–915); the equipment row is looked up in the loaded catalog (840–851); `duplicateEquipmentAcquisition` refuses a second same-id kit (963–969). Buying the bucket therefore creates a separate machine record, never a label on `skid_loader`.
- **Lead time:** `equipmentLeadTimeDays` returns catalog `lead_time_days: 0` for the bucket (`src/farmbench/engine/machinery.ts#equipmentLeadTimeDays`, 668–685); used is forced 0 (893); horizon guard at 972–985.
- **Source-derived used NAV arithmetic (finding SLB-USED-NAV):** `resaleValueAtCondition = round(150000 × 58/100) = 87000`; `appraisalResaleCents` wear `min(0.6, 2000/5000)=0.40`, age `floor(2000/1000)=2 → min(0.4, 2×0.05)=0.10`, haircut `0.25`: `87000 × (1 − 0.40 − 0.10) × 0.75 = 32625`. A 75,000c used purchase therefore enters the machinery NAV bucket at 32,625c (43.5% of price; 56.5% of price vanishes at acquisition). **source-derived arithmetic, not runtime-probed.**

## Resolved since prior audit (do not re-report as open)

- **COMMON-06** — `recommendationId` absent from the closed `buy_machine` schema: **resolved source-verified**. `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor` (1401–1420) merges `#DEALER_HANDLER_ARG_KEYS` (1367–1373) which lists `recommendationId`; the `recommendation_id` snake alias is normalized by `src/farmbench/tools/registry-types.ts#TOOL_ARG_ALIASES` (313) via `#normalizeToolArgKeys` applied in `src/farmbench/runner/dispatcher.ts#invokeToolCore` (1361). The buy handler validates a persisted, unexpired, matching advice read (999–1045).

## Findings

- **SLB-USED-NAV (Medium, open)** — used acquisition basis stacks catalog used price with condition/hours/age/haircut. Fix and regression scenarios in [findings-and-fixes.md](findings-and-fixes.md).

Back to the [pack index](README.md).
