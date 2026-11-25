# Findings and fixes — machine-age-condition farmer

Severity-ranked findings from a source-verified v2 re-analysis of the age/condition resale loop. Every section-4 symbol was opened in current source and its callers traced across `src/` and `tests/`; dispatcher registration, advertised schema, ledger settlement, NAV aggregation, validity seam and committed artifact were checked. One fixed-seed `--seed 1` probe was attempted and blocked by injected `Input/output error` on `bun`/`src/**` after several retries; **no runtime result is claimed**, and no live model provider was used.

## Summary table

| ID | Severity | Finding | Stage |
|---|---|---|---|
| F-01 | Medium-High | No engine-level valuation-validity seam; `engine/validity.ts` absent, provisional 4%/year and used-condition constants ungated. | 3, 8 |
| F-02 | Medium-High | NAV marks machinery at undepreciated `resaleValueCents` while sale realizes lower `machineSaleQuoteCents`; repair NAV gain ≠ cash recovery. | 5, 6, 7 |
| F-03 | Medium | Two divergent age curves (auction 4%/yr floor 0.4; direct sale 5%/yr cap 0.4 inside `appraisalResaleCents`). | 3, 7 |
| F-04 | Low | Hours→age proxy may not cross the 1,000 h boundary in one season; no artifact reports engine hours. | 2, 8 |
| F-05 | Medium | Repair result omits expected sale delta and downtime/readyTick; yard prerequisites not advertised. | 5 |
| F-06 | Low | `fullConditionValueCents` not in main `Observation.infrastructure.machines`; no valuation read tool. | 1, 4 |
| F-07 | Medium | No age/repair counterfactual in the committed artifact; baseline prose drifted. | 8 |
| F-08 | Info (works) | All four suspect helpers live; repair compounds NAV; both sale paths engine-priced and caller-price-safe. | 2–7 |
| F-09 | Info | Fixed-seed probe unreproducible here (EIO); all findings source-verified + committed artifact. | all |

---

## F-01 — Medium-High — no valuation-validity seam

- **Evidence:** `src/farmbench/engine/validity.ts` does not exist; only `src/farmbench/public/validity.ts` re-exports `ops-validity.ts`. No validity helper calls `machineAgeYears`, `fullConditionValueCents`, `USED_MACHINE_CONDITION` or `AUCTION_AGE_DEPRECIATION_PER_YEAR` (full-tree search). `AUCTION_AGE_DEPRECIATION_PER_YEAR = 0.04` is labelled "provisional, pending M9 review" (`src/farmbench/engine/machinery.ts:1101-1102`); `USED_MACHINE_CONDITION = 58` (`:316`) is catalog-independent. [[lat.md/validity#Publication gates]] [[lat.md/validity#Calibration and performance]]
- **Effect:** a stale or uncalibrated age/condition valuation cannot be flagged as invalid evidence, so the persona's "check full-condition value" step has no authoritative validity signal.
- **Fix:** implement an engine-level valuation-validity/calibration seam with a machine-resale band covering both age curves and the used-condition basis, or remove the nonexistent path from docs/prompts.

## F-02 — Medium-High — NAV mark diverges from realized sale value

- **Evidence:** `collectRawSums` machinery bucket = `sum(machine.resaleValueCents)` (`src/farmbench/engine/scoring.ts:384-386`), where resale = `fullConditionValueCents × condition/100` (`machinery.ts:266-294`). `machineSaleQuoteCents` additionally applies hours wear, age depreciation and a 0.25 haircut (`machinery.ts:1132-1139`; `transaction-friction.ts:127-145`). `repairNetNavCents` (`machinery.ts:615-623`) measures the pre-sale NAV uplift, not cash recovered at exit.
- **Effect:** repairs compound NAV but the uplift is mostly lost on sale; a used condition-58, 2,000 h machine is marked ~58% of basis yet realizes ~21.75% before commission/transport. No `navDeltaCents` is returned (`tools/registry/machinery.ts:614-629`).
- **Fix:** mark NAV from one engine quote or publish a reconciled `resaleValueCents`; return `navDeltaCents` and add a repaired-vs-unrepaired cash counterfactual.

## F-03 — Medium — two divergent age curves

- **Evidence:** auction uses `max(0.4, 1 − machineAgeYears × 0.04)` (`machinery.ts:1212-1215`); direct sale uses `min(0.4, ageYears × 0.05)` inside `appraisalResaleCents` (`:1132-1139`; `transaction-friction.ts:127-145`). Both are live and neither is configurable by the agent.
- **Effect:** the same machine's value depends on which sale tool is called, with no published explanation; the agent cannot reason consistently about age.
- **Fix:** consolidate on one published age curve or document both in `[[lat.md/machinery-labor#Machinery, labor, and stores#Acquisition and auctions]]` and echo the applied factor in both results.

## F-04 — Low — hours proxy may be frozen for the season

- **Evidence:** `machineAgeYears = floor(engineHours/1000)` (`machinery.ts:1111-1117`); used machines start at 2,000 h (`tools/registry/machinery.ts:435`) and wear adds per-order `lastProgressHours` (`machinery.ts:175-198`). `docs/reference/scripted-year-baseline.json` reports no engine-hour total.
- **Effect:** whether a fixed-seed season crosses 3,000 h (and moves the age factor) is unverified; the documented depreciation could stay at its purchase-age value all year.
- **Fix:** publish cumulative `engineHours`/`estimatedAgeYears` in the artifact and assert the 1,000 h boundary crossing under seed 1, or retune the ladder to achievable workload.

## F-05 — Medium — repair result omits cash-recovery context

- **Evidence:** `repair_machine` result data (`tools/registry/machinery-repair.ts:270-283`) includes `valueGainCents`/`netNavCents` but not the expected sale-price delta, `downtimeDays`/`readyTick` effect on cash flow, or yard parts/crew prerequisites (`:105-153,205-209`).
- **Effect:** an agent optimizing purely on `netNavCents` can make a cash-negative repair and cannot tell when the machine returns to service.
- **Fix:** add `expectedSaleDeltaCents`, `readyTick`, `downtimeDays` and yard prerequisites to the result and an opportunity hint.

## F-06 — Low — valuation not in the main observation

- **Evidence:** `Observation.infrastructure.machines` carries only `machineId`, `coldStartRiskPct`, `laidUp`, `freezing`, `mudWorkHours` (`observe-views.ts:1075-1084`); full valuation is in `get_machinery_status` (`tools/registry/machinery.ts:291-299`) and `sales.assetSales` (`observe-views.ts:810-822`). No `get_machine_valuation` tool exists.
- **Effect:** the agent must make an extra tool call and know where to look before a repair/sale decision.
- **Fix:** fold `engineHours`, `condition`, `resaleValueCents`, `fullConditionValueCents`, `estimatedAgeYears` and `saleQuoteCents` into `infrastructureView.machines`.

## F-07 — Medium — no age/repair evidence; prose drift

- **Evidence:** `docs/reference/scripted-year-baseline.json` publishes only `machinery_resale_auction` (`profitCents:-363522`, balanced ledger) via `src/farmbench/runner/scripted.ts:1139-1155`; no hours, age factor or repair NAV field. `README.md:3` and `lat.md/validity-evidence.md:11` quote figures differing from the JSON's −470,673 / +883,993 / +1,511,275¢.
- **Effect:** no committed 365-day proof that hours/age or repairs move cash/NAV for this persona.
- **Fix:** add a `machine_age_resale` mechanic scenario (buy used → log hours → repair → sale) publishing hours, age factors and NAV delta; reconcile prose.

## F-08 — Info (verified working, no fix required)

- All four section-4 helpers are live: `machineAgeYears` (`machinery.ts:1111-1117`; callers `:1136,:1214`, `tools/registry/machinery.ts:295,626`); `AUCTION_AGE_DEPRECIATION_PER_YEAR` (`:1102`, caller `:1214`); `USED_MACHINE_CONDITION` (`:316`, callers `tools/registry/machinery.ts:434,438-444`); `fullConditionValueCents` (`:256-263`, callers across engine/tools including `scenario.ts:361-363`, `machinery-auction.ts:179`).
- Repairs compound NAV: `dealerRepairQuoteCents` (`machinery.ts:586-594`) charges from current resale while `repairValueGainCents`/`repairNetNavCents` (`:599-623`) use the full basis; result echoes `netNavCents` (`tools/registry/machinery-repair.ts:276-279`). v1's neutrality finding is closed.
- Both sale paths use engine quotes and reject caller prices via schema (`input-schema-fallbacks.json#tools.sell_machine`/`#tools.list_machine_auction`); `sell_machine` and `settle_machine_auction` post real balanced cash/equipment/gain/loss and remove the machine.
- Work-order binding (`MACHINE_IN_USE`) blocks sale/listing; 1460-tick clock and dual-basis scoring intact ([[lat.md/simulation#Phase clock]]).

## F-09 — Info — fixed-seed probe unreproducible here

- **Evidence:** one `--seed 1` probe was attempted via `node_modules/.bin/bun`. `bun --version` succeeded, but `bun run farmbench run --seed 1` and inline `createRun`/`invokeTool` imports failed repeatedly with `Input/output error` on the bun executable and `src/**`. No runtime result was observed.
- **Effect:** no runtime evidence is claimed; all findings stand on source-verified caller chains plus the committed artifact. This is an infrastructure fault, not a source defect.
- **Fix:** re-run the probe on a stable filesystem and compare the final hash to `docs/reference/scripted-year-baseline.json`; no source change is warranted.

## Resolved since v1

- **Age/hours helpers dead or display-only** (v1 F-01/F-03 for this lens) fixed: `machineAgeYears` and the 4%/year factor are live in both sale quotes (`machinery.ts:1132-1139,1212-1215`; `tools/registry/machinery.ts:550`).
- **Condition applied twice** (v1 F-04) fixed: `fullConditionValueCents`/`resaleValueAtCondition`/`withRecomputedResale` (`machinery.ts:256-296`) ensure one application; `machinery-auction.ts:179` passes the basis as book.
- **Repair cannot compound NAV** (v1 F-05) fixed: `dealerRepairQuoteCents` and `repairNetNavCents` (`machinery.ts:586-623`; `tools/registry/machinery-repair.ts:181-183,276-279`).
- **No committed auction evidence** (v1 F-06) fixed: `machinery_resale_auction` is published in `docs/reference/scripted-year-baseline.json` (`scripted.ts:1139-1155`), though no age/repair counterfactual exists (F-07).
- **Dead acquisition helpers with caller-price mint seam** (v1 F-09) fixed: `buyMachine`/`sellMachine` are live and use `cashAlreadyPosted` (`equipment-acquisition.ts:11-13,42-63`; `tools/registry/machinery.ts:481-483,608-610`).
- **Stale validity-evidence prose** (v1 F-11) refreshed in `lat.md/validity-evidence.md:11`, though it has since drifted again (F-07).

## Recommended fix order

1. **F-02** — reconcile NAV and realized-sale bases and return `navDeltaCents`; this is the main score/cash discrepancy.
2. **F-01** — add the engine valuation-validity/calibration seam (or remove the dead reference) so provisional constants are gated.
3. **F-03** — unify the two age curves or document both explicitly in tool results and docs.
4. **F-05, F-06** — expose valuation and cash-recovery context through observation and repair results.
5. **F-04, F-07** — publish engine hours and a repair/age counterfactual; reconcile baseline prose.
6. **F-08** — preserve the verified helper chains and caller-price-safe sale paths; rerun the probe on stable storage.
