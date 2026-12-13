# Verification - swine / pork farmer

## Fixed setup

Seed `1`, ruleset `realism_v1`, livestock detail `individual`, opening
scenario `standard` (`CANONICAL_OPENING_ID`), horizon 365 days. No run was
executed; runtime **not re-probed** (no probe authorized, and the batch rules
forbid the full test suite and live providers).

## Method

1. Read the design docs directly under `lat.md/` (no `tests/`, no `plans/`)
   plus `README.md` and the root docs map.
2. Re-derived every material claim from current source: `TOOL_REGISTRY`,
   `availableToolsForState`, `exportToolSchemas`, `normalizeToolArgKeys`,
   `validateToolArgs`, `invokeTool`, then handler -> engine -> Night ->
   observation -> ledger -> scoring.
3. Labelled each claim **source-verified**, **committed-artifact**,
   **runtime-probed** or **historical**. Nothing here is runtime-probed.

## Verified in source

| Check | Result |
| --- | --- |
| Registry uniqueness assertion | `duplicate tool name in registry` throw at `src/farmbench/tools/registry.ts:850-856` |
| Swine tools registered once | `buy_livestock`, `manage_livestock`, `manage_water`, `send_to_processing`, `sell_product`, `process_livestock`, `get_welfare_report`, `manage_predation`, `manage_markets`, `get_processor_queue`, housing tools |
| Swine ration | four required components, all catalog-buyable |
| Growth curve | 1.5 -> 140 kg over 120 d, 0.85 kg/d ceiling, cap 140 kg; mature 220 kg |
| Breeding windows | sow 240 d / condition 2.5 / 114 d gestation |
| Farrowing paths | Night path calibrated; manual `parturition` diverges (SW-02) |
| Sow seam | `sowHead` written, bounded, never read (SW-03) |
| Sale gate parity | one gate for live, auction, product and carcass outlets |
| Caller price/grade ignored | echoed in `ignoredArgs`, never settled |
| Carcass weighed-pen gate | refuses unweighed swine with an enabling tool |
| Processor slot ledger | persisted, refuses before head removal |
| Curing line | raw pork accepted, finished price engine-owned |
| Welfare floor | `WELFARE_MINIMUM_STANDARD = 50`, processor door |
| NAV and scoring | `scoreFarmRun`, `computeDetailedNav`, forced-liquidation basis |
| `feedForGainKg` callers | definition + re-export only (SW-01) |

## Not verified

- No dispatcher probe: exposure is proven by registry declarations and
  handler tables, never executed calls.
- No 365-day run: no terminal-state result, no profitability.
- Seeded farrowing, disease, predation and processor draws were not executed.
- Housing capacity, quarantine and standstill were read, not exercised.
- The SW-04 price arithmetic is a catalog-anchor calculation, not a market
  simulation result.

## Environment limitations

- The `lat` CLI is not on `PATH` in this environment, so `lat search` /
  `lat locate` could not be used; the `lat_search` tool returned no results.
  Design docs were read directly instead.
- The batch rules forbid running the test suite or check chain, so no test
  evidence was produced.

## Evidence summary

Strongest: shared sale gate, caller-price refusal, persisted slot ledger and
state-derived grade (direct source reads). Weakest: runtime behavior,
seeded outcomes and economic viability.
