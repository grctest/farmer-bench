# Stage 2 — Right acquisition and cost

Verdict: **Partially functional**. Evidence class: **source-verified**; runtime not re-probed.

A right can be bought at a handler-derived price with a bounded term and a posted cash debit; a free provisional right/well still lets pivot and home-yard fields irrigate without a catalog purchase (WATER-A).

## Evidence matrix

| Claim | Source symbol / line | Evidence class | Result |
|---|---|---|---|
| IDs `WR-<fieldId>` / `WELL-<fieldId>`, expiry `year + max(1, years)` | `water-rights.ts#permitId/#wellId` (174–182), `#acquireWaterRight` (325–333) | source-verified | Pass |
| Price `annual_limit_ml×2,500×years + max_flow_lpm×100×years + acres×1,000` is handler-derived | `tools/registry/water.ts#buy_water_right` (368–372) using `source.annual_limit_ml`, `source.max_flow_lpm`, `field.acres` | source-verified | Pass |
| Caller cannot forge a larger limit | limit comes only from `waterSourceById(context.catalog.water, sourceId)` (332–338); caller `acres` echoed in `ignoredArgs` (361–362) | source-verified | Pass |
| Caller cannot forge a longer term | `years = clamp(floor(...), ≥1)` then `MAX_WATER_RIGHT_YEARS = 10` guard (347–360) | source-verified | Pass |
| Cash posts once; right/well persist | `postLedgerEntry('Buy water right', land debit / cash credit)` (462–470) and `finance.cashCents -= costCents` (476–479) | source-verified | Pass |
| Re-purchase cannot reset annual use | `acquireWaterRight:330` `usedMl = Math.min(priorRight?.usedMl ?? 0, source.annualLimitMl)` | source-verified | Pass (prior WATER-B resolved) |
| Drought-unavailable source refused at purchase | `buy_water_right:406–424` `deliverableCapacityLpm <= 0` → `SOURCE_UNAVAILABLE_DROUGHT` | source-verified | Pass |
| Caller tariff override refused/echoed | `ignoredArgs` `energyCostCentsPerKwh` (363–366); tariff written from catalog (452–461) | source-verified | Pass |
| A free provisional right/well exists for pivot/home-yard parcels | `#parcelSupportsIrrigation` (185–193), `#defaultRight` (216–228), `#defaultWell` (231–243), `#ensureFieldWater` (257–293) | source-verified | **WATER-A** |

## Complete trace

- **Exposed:** one `buy_water_right` entry (registry water.ts:318) with hand-written required alternatives and a domain-wide validation schema; aliases `sourceId/source_id/source` are normalized by `normalizeToolArgKeys` and `TOOL_ARG_ALIASES`.
- **Reachable:** phase M/A/E, no domain prerequisite, `INSUFFICIENT_FUNDS` names `borrow_operating_line`. A `SOURCE_UNAVAILABLE_DROUGHT` refusal names waiting or another source; a capacity regression can be accepted with `allowCapacityRegression` (428–442).
- **Executed:** `#acquireWaterRight` validates a finite positive `capacityLpm`, normalizes the annual reset via `#normalizeWater`, replaces any prior right/well of the same id (no duplicate), preserves prior `usedMl`, and sets `expiresYearIndex`. The handler adds `energyCostCentsPerKwh` from the catalog source.
- **Effective:** the persisted right sets `annualLimitMl`, `sourceType`, `acres`, tariff and expiry; the well sets `capacityLpm`, `pumpEfficiency`, `energyKwhPerMl`, `condition`. These are the values read by feasibility and settlement. `#defaultWellCapacityLpm` bounds the provisional well to the right's deliverable volume spread over the year, capped at 3,000 LPM.
- **Observable and recoverable:** the tool returns `rightId`, `wellId`, `years`, `costCents`, `annualLimitMl`, `capacityLpm`, `parityBasisLpm`, `droughtSeverity`, `availabilityFactor`, `droughtAdjustedCapacityLpm`, `energyCostCentsPerKwh`, `ignoredArgs` and warnings. Unknown field/source, bad acres/years and insufficient cash are specific non-destructive codes.
- **Settled and durable:** balanced ledger posting and a single cash debit; `#assertWater` (`state/invariants-sensing-marketing-water.ts:359–432`) rejects duplicate ids, non-finite/non-positive well capacity, `usedMl > annualLimitMl`, and malformed dates. Right expiry is checked by `#ensureFieldWater` (279–284) at later calls.
- **Repeatable and economical:** re-buying carries used volume and replaces the prior seam; a duplicate id is filtered rather than appended. The price is ~282,000¢ for the surface source on a typical 40-acre field, vs. a whole-season energy bill under ~1,300¢ (stage 5).

Finding raised at this stage: **WATER-A (Medium)** — the provisional default right/well bypasses purchase and tariff on pivot/home-yard parcels. `WF-01 (Low)` — the validated `acres` argument is echo-only. See `findings-and-fixes.md`.
