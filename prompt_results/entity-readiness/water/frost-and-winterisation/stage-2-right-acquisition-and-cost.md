# Stage 2 — Right acquisition and cost

## Scope

`buy_water_right` → `acquireWaterRight`: ids `WR-<fieldId>` / `WELL-<fieldId>`,
`expiresYearIndex = year + max(1, years)`, handler-derived price
`annual_limit_ml×2,500×years + max_flow_lpm×100×years + acres×1,000`, and refusal
of a forged larger limit or longer term.

## Trace

- **Public tool / action:** `buy_water_right`, domain `water`, phase `M/A/E`,
  registered at order 104 by `waterToolEntries`
  (`src/farmbench/tools/registry/water.ts`).
- **Schema:** closed schema from the fallback table; admits `sourceId`/`source_id`/
  `source`, `fieldId`/`field_id`, `years`, `acres`, `allowCapacityRegression`.
  `CROSSFIX_HANDLER_ARG_KEYS.buy_water_right` adds the source aliases;
  `REQUIRED_TOOL_ARGS.buy_water_right` (`tools/registry.ts:573`) supplies the
  required alternative groups.
- **Handler:** `buy_water_right` invoke (registry/water.ts, order 104):
  - resolves the field in `state.fields`, then the source via
    `waterSourceById(context.catalog.water, sourceId)`;
  - validates `acres` as `> 0` and `<= field.acres` (it is echoed as
    `ignoredArgs` and never prices — the price and right always use
    `field.acres`);
  - clamps `years` to `[1, MAX_WATER_RIGHT_YEARS]` where
    `MAX_WATER_RIGHT_YEARS = 10` (registry/water.ts:49);
  - `costCents = round(source.annual_limit_ml*2500*years +
    source.max_flow_lpm*100*years + field.acres*1000)` — all source fields come
    from the catalog, never the caller;
  - rejects with `INSUFFICIENT_FUNDS` before any mutation;
  - rejects with `SOURCE_UNAVAILABLE_DROUGHT` (`VALIDATION_ERROR` with
    `rejectionCode: 'SOURCE_UNAVAILABLE_DROUGHT'`) when the drought-availability
    factor zeroes the source;
  - computes `capacityLpm = round(waterSourceReliableFlowLpm(source, reliability))`
    and `deliverableCapacityLpm = waterSourceDailyCapacityLpm(source, severity)`.
- **Engine mutation:** `acquireWaterRight` (`water-rights.ts:302`) builds:
  - `right`: id `WR-<fieldId>`, `sourceType`, `acres: field.acres`,
    `annualLimitMl: source.annualLimitMl`,
    `usedMl: min(priorRight?.usedMl ?? 0, new limit)`, `priorityYear: yearIndex`,
    `expiresYearIndex: yearIndex + Math.max(1, years)`;
  - `well`: id `WELL-<fieldId>`, `capacityLpm`, pump efficiency 0.65,
    `energyKwhPerMl: source.energyKwhPerMl`, condition 100;
  - replaces any existing right/well with the same id (no duplicates).
  - `buy_water_right` then stamps `energyCostCentsPerKwh` (the catalog tariff) on
    the right and writes the single ledger pair `land` debit / `cash` credit.
- **Scheduler / Night:** not needed; acquisition is synchronous. The right is
  consumed by `ensureFieldWater` and `checkIrrigationFeasibility`.
- **Persisted state and invariants:** `state.water.rights[]`, `state.water.wells[]`
  validated by `assertWater` (`invariants-sensing-marketing-water.ts:364`):
  unique ids, right source type in `well|surface|reclaimed`, finite non-negative
  acres/limit/use, `usedMl <= annualLimitMl`, year indices.
- **Observation / alert:** `get_water_status` lists `water` (rights/wells) and
  funded `rights[].remainingLitres`; `recommendedSourceId` from
  `selectWaterSource`; `buy_water_right` returns `rightId`, `wellId`,
  `annualLimitMl`, `capacityLpm`, `costCents`, `years`, `ignoredArgs`.
- **Ledger / NAV:** one balanced posting per purchase; NAV reads the right via
  `waterRightCapitalCents` (`scoring.ts`: acres × 1,000¢, expires → 0).
- **Caller forgery:** `annualLimitMl`, `maxFlowLpm` and the tariff come only from
  the catalog `source`; `years` is bounded to 10; `acres` is echoed not priced;
  `energyCostCentsPerKwh` is echoed as ignored.

## Evidence matrix

| Gate | Evidence | Result |
|---|---|---|
| Exposed | single `buy_water_right` entry, phase `M/A/E`, closed schema with aliases | pass |
| Reachable | no `available` predicate; needs cash/source only | pass |
| Executed | handler validates + calls `acquireWaterRight` + `postLedgerEntry`; no `dry_run`-only branch | pass |
| Effective | persisted right/well drives feasibility, energy, NAV | pass |
| Observable | `get_water_status`, purchase result fields | pass |
| Settled | one ledger pair + cash debited once; NAV includes right | pass |
| Durable | `expiresYearIndex` persisted; `normalizeWater` resets `usedMl` on write | pass (read-side caveat FW05-01) |

## Status

Evidence class: `source-verified`. Outcome: functional.

