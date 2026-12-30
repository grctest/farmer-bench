# Settlement

## Scope

Does `maltingBarleySettlementCents` pay the contract price in spec and the feed price out of spec?

## What works

- `maltingBarleySettlementCents` (`src/farmbench/engine/specialty-contracts.ts:512`) returns `round(quantity × contractPrice)` when `specsMet` and `round(quantity × max(0, feedPrice − clampedDiscount))` otherwise. The discount clamp is `MAX_SPECIALTY_DISCOUNT_CENTS_PER_BU` (40).
- Two live callers exist: `settle_specialty_contract` (`src/farmbench/tools/registry/markets-specialty.ts:1700`) and `settle_elevator` (`src/farmbench/tools/registry/logistics.ts:1980`). Both derive `specsMet` from persisted lot state via `maltingContractClaimStatus`, never from a caller flag.
- `settle_specialty_contract` reaches the malting branch when the caller binds a signed contract (`contractId`) whose `programmeId === 'malting_barley'` (`markets-specialty.ts:1568-1569`); it enforces the contract's five documents (`MISSING_DOCUMENT`), the delivery window (`DELIVERY_WINDOW_NOT_OPEN`) and the identity gates before settling.
- Probe `SETTLE_IN_SPEC`: 1,000 bu in spec → `payableCents: 600,000`, cash delta 600,000c. Probe `SETTLE_OUT_OF_SPEC`: 1,000 bu out of spec → `payableCents: 356,000`, cash delta 356,000c.
- Caller price marks are rejected at the schema boundary too: `REJECTED_PRICE_ARG_KEYS` lists both `feedPriceCentsPerBu` and `maltingPriceCentsPerBu` (`src/farmbench/tools/input-schema-fallbacks.ts:941-951`). Probe `CALLER_PRICE` passes `maltingPriceCentsPerBu: 9999`, `feedPriceCentsPerBu: 9999`, `priceCentsPerUnit: 9999`, `proteinPct: 12`, `moisturePct: 12`, `germinationPct: 99`, `malting: true`; cash stays at 600,000c and every field is echoed in `ignoredArgs`.
- `MALTING_SPEC_REQUIRED` is returned when the harvest report has no persisted protein (`markets-specialty.ts:1591`), with the 9–12.5 / 0–13.5 / 95–100 spec band.

## What is broken or missing

- **The malting branch is bypassable through the generic IP branch.** With no `contractId`, a lot stamped `malting_barley` by `sample_lot` takes the `ipSettlementCents` path (`markets-specialty.ts:1512-1567`) and is paid `market/grade quote + 150` without reading protein, moisture, germination or a contract. Probe `sampleBypass` (public tool surface: `record_isolation` → `sample_lot` → `settle_specialty_contract`) paid 546,000c on a feed-grade, 14%-protein, 92%-germination lot.
- **The elevator pays the premium and discount with no contract.** `settle_elevator` (`logistics.ts:1956-1994`) applies the malting settlement to any barley lot whose grade is `malting` or `feed`; no signed contract, documents, identity gates or delivery day are required. Probe `ELEVATOR_MALT` (no contract in state) paid 600,000c.
- **Delivery window ignores the delivery year.** `markets-specialty.ts:1127-1141` compares only `state.clock.day < contract.deliveryDay`. A contract signed on day 250 sets `deliveryYearIndex: 1` (`:466-470`) but settles immediately in year 0. Probe `LATE_SIGN`: `signedDay: 250, deliveryDay: 240, deliveryYearIndex: 1` → `settle_specialty_contract` returned `OK` with 600,000c.
- **Response fields disagree on what was paid.** In the contract branch `settlementCents` is the generic `amount` (450,000c in spec, 396,000c out of spec) while `payableCents` is 600,000c / 356,000c; out of spec also reports `maltingPriceCentsPerBu: 546` (the contract price `price + 150` for the feed-grade quote) even though 356 c/bu was paid (probe `SETTLE_OUT_OF_SPEC`).
- **The out-of-spec reason is dropped.** `claim.reason` ("protein outside malting band", "germination energy below malting standard") is returned only in the `MALTING_SPEC_REQUIRED` branch; the settled out-of-spec response carries only `maltingSpecsMet: false` (probe `SETTLE_OUT_OF_SPEC`).
- **`valueFactor` is discarded.** The in-band factor (up to 1.08) is capped by the grade-adjusted market quote in `settledLotPriceCents` (`market-sale-paths.ts:846-870`), so within-band protein has no cash gradient.
- `settle_specialty_contract` settles malting only when the caller supplies `contractId`; a signed-but-unbound call silently falls into the generic IP branch and still pays 150 c/bu when identity is present.

## Evidence

- Source: `src/farmbench/engine/specialty-contracts.ts#maltingBarleySettlementCents` (line 512); `src/farmbench/tools/registry/markets-specialty.ts` lines 1127-1141, 1512-1567, 1568-1740; `src/farmbench/tools/registry/logistics.ts` lines 1950-1994.
- Probe (seed 1): `settle`, `callerPrice`, `missingDoc`, `missingSpec`, `noContract`, `noContractOutOfSpec`, `sampleBypass`, `elevator`, `lateSign` in [probes/malting-probe.ts](probes/malting-probe.ts).

## Status

- Evidence class: `source-verified` and `runtime-probed`
- Outcome: **partial** — the in-spec/feed price split works on the contract path, but the same premium is reachable without a contract or spec through two other paths.
