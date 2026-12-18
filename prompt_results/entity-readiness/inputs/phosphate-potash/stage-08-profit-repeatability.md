# Stage 8 — Profit, invariants and repeatability (`fertilizer-p2o5` / `fertilizer-k2o`)

Persona: seed `1`, `realism_v1`, canonical `standard` opening, 365-day horizon.
**Verdict: not verifiable.** Technical support is source-live and durable;
economic viability of this specific input is **not evidenced** — no fixed-seed
P/K careful-vs-control run was executed (runtime probes are forbidden here) and
no P/K response lens exists in the committed reference artifacts. All source
claims below are **source-verified**; reference-year statements are
**committed-artifact**.

## Evidence matrix

| Gate | Status | Evidence (current symbol) | Class |
|---|---|---|---|
| Exposed (E) | pass | Purchase (`order_input`), application (`fertilise_field`, `variable_rate_apply`), reads (`get_input_market`, `get_nutrient_status`, `get_nav_breakdown`) are registered. | source-verified |
| Reachable (R) | pass | No hidden prerequisite beyond catalog products, cash, inventory, field/crop state as established in stages 1-3. | source-verified |
| Executed (X) | pass | `engine/tick.ts#runTick` fixes the 16-system order (26-43), runs every system (102-104), checks summary invariants every tick (109) and the full hub by default (116-118). | source-verified |
| Effective (F) | pass | P/K → soil pool → Liebig sufficiency → `nutrientQuality` → daily quality → yield → graded lot → NAV (`agronomy.ts:1431-1442, 2017-2019`; `crop-nutrients.ts:297-305`; `scoring.ts#environmentalQualityBreakdown` 569-600). | source-verified |
| Observable (O) | pass | Read tools and `buildObservation` expose inventory, price, soil P/K, sufficiency, NAV breakdown; no caller label enters settlement. | source-verified |
| Settled/durable (S) | partial | Whole-field posting balanced once (`ledger.ts#postLedgerEntry` 150-191; `crop-operations.ts:592-611`), inventory/soil/NAV survive the tick (`assertStateInvariants` 188, 1232-1236). Zoned P/K expense missing (PK-11). | source-verified |
| Repeatable (P) | not verifiable | Source supports a second cycle from persisted pools, but no fixed-seed two-season run or P/K response counterfactual was executed here; runtime behavior was not re-probed. | source-verified (mechanism) / not verified (run) |

## Reconciliation attempted from source (no runtime probe)

A source-only cash-and-effect sketch for one P/K cycle, with **no numerical
profit claim**:

1. **Cost out** — `order_input` debits `prepaid_expenses` / credits `cash` at
   catalog-derived `unitPriceCents × quantity` (`input-market.ts:662-813, 921-933`);
   delivery mints the lot with `valueCents = amountCents` (1078-1115).
2. **Cost applied** — whole-field completion consumes lot value and posts
   `fertilizer` debit / `inventory` credit (`crop-operations.ts:552-611`);
   zoned completion consumes the lot with **no posting** (PK-11).
3. **Effect** — elemental P/K enters soil (`fertilizer.ts:77-84`, `soil.ts#applyNutrients`);
   sufficiency is `min(N,P,K)` and burn factors cap over-application
   (`crop-nutrients.ts:297-305`); the daily quality product feeds biological
   yield at harvest; harvest export is capped by the pool (`crop-nutrients.ts:369-382`).
4. **Settlement** — grain lot value is priced through the shared sale path; NAV
   includes inventory and a signed soil N/P/K bucket (`scoring.ts#computeNav`,
   `#environmentalQualityBreakdown`).
5. **Invariants** — ledger balanced, cash reconciled, fertilizer reservations
   bounded by inventory, soil pools validated at each tick
   (`state/invariants.ts:188, 1054-1059, 1232-1236`).
6. **Second season** — pools and lot ids persist across day-365 rollover
   (`state/invariants.ts` year guards; `tick.ts` full-hub cadence); no source
   evidence of a P/K-specific reset. This is a mechanism claim, not a run claim.

**Why economics is not verifiable:** no fixed-seed dispatcher probe was
authorized, and `docs/reference/scripted-year-baseline.json` carries 120 lens
counterfactuals with **no P/K lens**; the three reference attempts are
unprofitable overall (`lat.md/validity-evidence.md` — **committed-artifact**).
Neither generic reference profitability nor one seed establishes the profitability
of buying and applying P₂O₅/K₂O.

## Complete trace

| Link | Current reality |
|---|---|
| Public tool/action + exact schema | `order_input` (65 keys), `fertilise_field` (183), `variable_rate_apply` (179), `get_nav_breakdown`, `get_input_market`, `get_nutrient_status`. |
| Registration / availability predicate | Single registrations in `inputsToolEntries`, `fieldWorkToolEntries`, `observabilityToolEntries`, `marketsToolEntries`, spread into `TOOL_REGISTRY`. |
| Handler | Stages 2-7 handlers; no P/K-specific profit tool. |
| Engine mutation | Soil pools, inventory lots, ledger postings, stand quality, harvest lots, NAV buckets. |
| Scheduler/Night caller | `runTick` canonical order; `runScheduler`; `createFinanceSystem` night wrappers (`lat.md/finance-night.md`); scoring at tick and terminal. |
| Persisted state and invariants | `assertStateInvariants` (ledger/cash/soil/reservations), `assertSummaryInvariants` every tick; `scoreFarmRun` dual basis (`scoring.ts#scoreFarmRun` 1305-1313). |
| Observation / alert | `buildObservation`, `get_nav_breakdown`, `get_nutrient_status`; notice dedup under env flag (`tick.ts:110-114`). |
| Ledger/NAV settlement | At-most-once `postLedgerEntry`, NAV with inventory/soil buckets, forced-liquidation haircut (`scoring.ts#FORCED_LIQUIDATION_HAIRCUTS` 1055). |
| Exact source symbols | `engine/tick.ts#runTick`, `#CANONICAL_SYSTEM_ORDER`; `engine/ledger.ts#postLedgerEntry`; `engine/scoring.ts#scoreFarmRun`, `#computeNav`, `#environmentalQualityBreakdown`; `engine/state/invariants.ts#assertStateInvariants`. |
| Evidence class | source-verified (mechanism); committed-artifact (reference-year); no runtime-probed evidence. |

## Findings

- **PK-7 (Low)** — no committed P/K response counterfactual; economics not
  evidenced. Fix and regression scenarios in
  [findings-and-fixes.md](findings-and-fixes.md).
- **PK-11 (High)** — zoned P/K expense gap affects the reconciliation step 2.
- Technical support for P/K is **partially functional** overall because of
  PK-11/P12/P13/PK-1; economic viability is **not verifiable**.
