# Gate 10 — Repeatable and economical

**Verdict: Partially functional.**

A second season can repeat the whole-field cover-mix cycle without harness faults
and the pipeline is deterministic. Guard paths fail safely (validation errors,
`FIELD_OCCUPIED`, `PRECONDITION_FAILED`, `UNSUPPORTED_CROP`). But the economics
are not coherent: the seed charge is zero without a catalog, grazing is
reclaimable nightly, the service credit is flat, and a zoned field loses the
credit; support cost is separate from viability.

## Trace tuple

| Element | Evidence |
|---|---|
| Public tool / action | `plant_field`, `terminate_crop`, `graze_cover_crop`, `plant_intercrop`, `terminate_intercrop`, repeat next season |
| Registration / availability | `TOOL_REGISTRY` + `availableToolsForState` (phase/predicate/prerequisite) |
| Handler | `createPlantingWorkOrder`, `createTerminateWorkOrder`, `createZonedTerminateWorkOrder`, `plantIntercrop`, `grazeCoverCrop`, `terminateIntercrop` |
| Engine mutation | per-field state as in gates 2–9 |
| Scheduler / Night caller | `runTick`; `scheduler/index.ts`; `advancePhase` rollover |
| Persisted state | `workOrders`, `fields`, `ledger`, `clock`, `fieldHistory` (last 4 seasons) |
| Observation / alert | `get_field_status`, `get_intercrop_status`, `weedManagementAlerts` |
| Recovery | terminate / re-seed / graze |
| Buyer / disposal gate | grain refusals; forage hay leak (F4) |
| Ledger / NAV | service credit once per field-year; history is bounded to 4 seasons; a new crop year allows a new credit |
| Evidence class | `source-verified` |

## Repeatability checks (source-derived)

- **Determinism**: no RNG is used in `plantIntercrop`, `grazeCoverCrop`,
  `terminateIntercrop`, or `applyCoverTermination` except weather reads in
  `grazeCoverCrop` (`dailyWeather(seed, clock.day)`). No hidden random stream
  changes the cover settlement.
- **Second season**: `withFieldHistory` keeps 4 seasons; the `cover_mix` row
  from year 0 is retained at least through year 3, so the follower sees the
  predecessor; after 4 seasons it ages out (documented bound).
- **Guard paths fail safely**:
  - `plantIntercrop`: `UNKNOWN_FIELD`, `FIELD_UNAVAILABLE` (pond),
    `UNKNOWN_PRODUCT`, `PRECONDITION_FAILED` (existing unterminated intercrop),
    `INSUFFICIENT_FUNDS`.
  - `grazeCoverCrop`: `PRECONDITION_FAILED` (no cover / rest / floor / no head),
    `UNKNOWN_HERD`, `UNSUPPORTED_SPECIES`, `RECORD_CAP_EXCEEDED`,
    `INSUFFICIENT_FUNDS`, `VALIDATION_ERROR` (days 1–30).
  - `terminateIntercrop`: `UNKNOWN_FIELD`, `PRECONDITION_FAILED` (age < 30 or
    already terminated), `UNKNOWN_PRODUCT`.
  - `terminate_crop`: `NO_CROP`, `NOT_A_COVER` (non-failed non-cover),
    `ENABLING_TOOL_REQUIRED` from `terminate_intercrop`.
  - `plant_field`: `FIELD_OCCUPIED`, `FIELD_NOT_TRAFFICABLE`,
    `COLD_SEEDBED_ZERO_YIELD`, `UNSUPPORTED_CROP`, `UNPRICED_CROP` paths.
  - `harvest`: `UNPRICED_CROP` / `UNSELLABLE_CROP`.
- **No harness fault observed in source**: all refusal codes are returned (not
  thrown) from tool handlers; `harvestZone`/`harvestToInventory` throw
  `ToolInputError` which the dispatcher classifies as `VALIDATION_ERROR`.

## Economical results (source-derived, no runtime score)

- **Whole-field healthy cycle (40 ac)**: seed cost is priced only through
  seed inventory (`seed-cover_mix` at 95¢/lb; 93 lb/ac blend → ~8,835¢/ac if
  bought); service credit `+200,000¢` once; N `+42.6 kg/ha`; residue
  `+3,707 kg/ha` (0.6 × 6,178); weed bank × 0.85. With no catalog the seed
  charge is 0 (so support-only runs leave seed unpriced).
- **Zoned cycle**: service credit `0¢`, N `0`, residue `0`, seedbank unchanged
  (F1). The credit is the only settlement, so the cycle is uneconomic.
- **Interseed seam**: costs 4,600¢/ac seed, gets full 6,178 kg/ha on day 1,
  43 kg/ha N after 30 days, no history / service credit; can also be grazed
  immediately and re-minted nightly (F2/F3).
- **Failed stand**: flat `+200,000¢` service credit on 40 ac even at
  `biomassFraction = 0` (F3).
- **Hay leak**: `manage_forage` mow/bale + `sell_forage` can produce cash
  outside the service credit (F4).
- **Support cost vs viability**: no explicit per-call support cost exists; the
  only charges are the modelled seed/labour/machine entries, which are separate
  from the viability verdict.

## Verdict rationale

- Repeatable and deterministic in the engine; no harness fault path found.
- Economically incoherent because of the flat credit, the zoned omission, the
  free interseed biomass and the hay cash leak.
