# Findings and fixes — storage → drying → sale-grade (current source)

**source-verified** unless labeled. Seed 7, `standard`, default opening with a wet grain lot, bin capacity and dryer fuel, 365-day horizon; no runtime success claimed.

## SD-01 — Ticket builder takes grade discount from caller; not every outlet derives it [Medium]

- **Evidence**: `engine/elevator.ts#buildSettlementTicket:871` accepts `gradeDiscountCents`, `dryingFeeCents`, `shrinkQuantityBu` and `priceCentsPerBu` directly from its caller. `tools/registry/logistics.ts:824-835` supplies `gradeDiscountCents: chosen.discountCents`, while `tools/registry/community.ts:572-577` builds a ticket without any `gradeDiscountCents`. `effectiveGradeForLot` is a separate read at `logistics.ts:1611` and other outlets; nothing forces the ticket input to come from it.
- **Impact**: the seam's claim that "every sale outlet reads the same persisted truth" is only partially realized at settlement. An outlet that omits or mis-derives `gradeDiscountCents` can pay a `sample`-flagged lot closer to a conforming price.
- **Exact fix**: add an engine helper `settlementTicketForLot(lot, priceCentsPerBu, …)` in `src/farmbench/engine/elevator.ts` that resolves `gradeDiscountCents` from `effectiveGradeForLot(lot)` and `gradeDiscountFromPriceCents`, then replace every direct `buildSettlementTicket` call in `logistics.ts`, `community.ts`, `finance.ts` and Night paths with that helper; keep `buildSettlementTicket` as the balanced line-item primitive.
- **Positive regression**: a persisted `sample` lot settles with a `grade_discount` line at every outlet, and two outlets price the same lot identically.
- **Negative regression**: a caller-supplied `gradeDiscountCents` of `0` is ignored for a `sample` lot; net cash never exceeds the conforming-price minus the canonical sample haircut.

## SD-02 — Grade gate falls through when moisture is absent [Low]

- **Evidence**: `engine/drying.ts#effectiveGradeForLot:819` returns `lot.grade` unchanged when `moisturePct` is not a number, before any mycotoxin risk test.
- **Impact**: a lot object with a cleared moisture field and an upgraded `grade` label bypasses the `sample` downgrade. All production callers pass persisted lots, so this is a latent rather than currently reachable exploit.
- **Exact fix**: in `src/farmbench/engine/drying.ts#effectiveGradeForLot`, treat a missing `moisturePct` as unknown/fail-closed for wet-grain profiles (return `sample` when `wetHoldingHours > 0` or `donRiskPct > 0`, otherwise keep grade) and document the fallback.
- **Positive regression**: a persisted wet lot with valid moisture still downgrades to `sample` at every outlet.
- **Negative regression**: a lot with no moisture but a positive DON risk returns `sample`, not `US No. 1`.

## SD-03 — Night decay does not advance lot temperature [Low]

- **Evidence**: `engine/crop-quality.ts#advanceStoredCropQuality:1005-1204` rewrites `grade`, `valueCents`, `quantity` and `storageLossPct`, but never writes `grainTemperatureC`; `engine/drying.ts#lotBinTemperatureC` and `mycotoxinRiskIndex:824` read the persisted stamp.
- **Impact**: heating is represented through `wetHoldingHours`/DON and price decay, not a nightly temperature rewrite as the prompt text describes; the risk gate can under-state a warming bin.
- **Exact fix**: either add a bounded nightly temperature drift to `advanceStoredCropQuality` from moisture and `wetHoldingHours`, or amend the design doc to state that temperature is harvested-stamped and heating is carried by wet hours/DON.
- **Positive regression**: a wet lot held past its limit shows a rising bin temperature and a `sample` gate at the next sale.
- **Negative regression**: a cool, dry lot's temperature stays within the catalog safe band and its grade is unchanged.

## Now-fixed / resolved

- `binMixingDecision` derives spread from resident lots and the incoming lot (`storage-logistics.ts:743`).
- `dryGrainLot` writes bounded moisture and grade, charges once, and `estimateDrying:145` makes a second dry pass free.
- One `effectiveGradeForLot` gate is consumed by spot, limit, elevator, logistics and Night paths.
- `advanceStoredCropQuality` is a live Night writer with capped loss and in-place regrade (`agronomy.ts:1581`).
- `computeNav` counts each lot once; `buildSettlementTicket` balances and floors net cash.

## Non-findings / verified-correct boundaries

Whole-bushel rounding in `storage.ts:712` keeps lot quantities as safe integers; `buildSettlementTicket` rejects shrink above delivery and non-integer negative deductions; the one-year reference artifacts remain dated evidence only. Runtime settlement success and economics are **not verifiable** here.
