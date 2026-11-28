# Machine-age-condition farmer — agentic readiness audit (v2, re-run on current source)

**Lens.** Hours proxy for age and stable full-condition value; check whether repairs compound NAV. Scope is age/condition-to-value transmission only.

**Evidence legend.** `[SV]` source-verified by direct read and live-caller chain. `[RP]` runtime-probed fixed-seed dispatcher (`seed:'1'`). `[CA]` committed artifact (`docs/reference/scripted-year-baseline.json`). No live model provider was invoked.

## Verdict

**Partially ready.** `machineAgeYears` and `AUCTION_AGE_DEPRECIATION_PER_YEAR` are live in settlement, `fullConditionValueCents` is stable, `USED_MACHINE_CONDITION` is a live buy-path stamp, and `collectRawSums` uses the live `resaleValueCents` field. The decisive residual defect is the same one seen in prompt 48: repairing an opening-fleet machine *reduces* scored NAV while reporting a positive value gain, so repairs do not compound NAV. `evaluateValidityGates` is a publication gate and does not gate machine valuation (the prompt's suspicion there is a category error, marked resolved).

## Grounding

Read root `README.md` and the non-test docs, especially `lat.md/machinery-labor.md#Machinery wear`, `lat.md/machinery-labor.md#Acquisition and auctions`, `lat.md/scoring.md#NAV and outcomes`, `lat.md/validity.md#Publication gates`, `lat.md/agent-readiness.md#Sales and valuation prompts`.

## Document index

| Stage | Document | Status |
|---|---|---|
| 1. Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Condition/hours/full basis visible in `get_machinery_status`, not in `buildObservation`. |
| 2. Age proxy | [stage-2-age-proxy.md](stage-2-age-proxy.md) | Hours→years live in auction/resale, with a calendar-date upgrade. |
| 3. Depreciation | [stage-3-depreciation.md](stage-3-depreciation.md) | 4%/year age factor live at settlement. |
| 4. Condition baseline | [stage-4-condition-baseline.md](stage-4-condition-baseline.md) | Stable basis exists but opening and recompute paths disagree. |
| 5. Repair effect | [stage-5-repair-effect.md](stage-5-repair-effect.md) | HIGH: repair drops NAV while reporting a gain. |
| 6. NAV aggregation | [stage-6-nav-aggregation.md](stage-6-nav-aggregation.md) | `collectRawSums` uses live resale field, so the bad write reaches NAV. |
| 7. Sale settlement | [stage-7-sale-settlement.md](stage-7-sale-settlement.md) | Engine quote authoritative; caller price silently ignored. |
| 8. Settlement and evidence | [stage-8-settlement-and-evidence.md](stage-8-settlement-and-evidence.md) | Probe + proxy lens delta. |
| Findings | [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked F-01..F-03. |

## Cross-cutting source facts

- `machineAgeYears` (`engine/machinery.ts:1450-1456`), `machineAgeYearsAt` (`:1465-1496`), `AUCTION_AGE_DEPRECIATION_PER_YEAR` (`:1441`), `USED_MACHINE_CONDITION` (`:512`).
- `realisticResaleValueCents` (`:477-492`) calls `machineAgeYears` at `:488`; `auctionRealisedGrossCents` uses `machineAgeYearsAt` at `:1593` and the 4%/year factor at `:1594-1597`.
- `withRecomputedResale` (`:453-466`) is the single condition-write site; `repairMachine` calls it at `:366`; `repairValueGainCents` (`:896-909`) and `repairNetNavCents` (`:912-920`) are consumed by `tools/registry/machinery-repair.ts:397-398`.
- `collectRawSums` machinery bucket: `engine/scoring.ts:549-552`.
- Validity gates: `validity/gates.ts#evaluateValidityGates:190` — publication evidence only, no machine-valuation verifier.
