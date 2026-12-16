# Findings and fixes: EQIP cost-share

Evidence: source-verified. No runtime probe was run.

## F-01 (High) Preapproval can be obtained after the practice work

- Where: `src/farmbench/tools/registry/programs.ts#apply_eqip_preapproval` (`:1406-1507`); claim check `:898-923`.
- Why it matters: the claim only tests for the preapproval key; nothing records when it was issued relative to the completed work, so the "practice before approval" gate is defeated by applying afterwards.
- Fix: stamp the preapproval with the clock day and require `preapprovalDay <= first completed practice work-order completion day`; reject otherwise with `PRACTICE_BEFORE_APPROVAL`.
- Positive regression: preapprove on day 40, complete work on day 60, claim succeeds.
- Negative regression: complete work on day 40, preapprove on day 60, claim returns `PRACTICE_BEFORE_APPROVAL`.

## F-02 (Medium) Preapproval practice is an unbounded caller label

- Where: `programs.ts:1433-1443`.
- Why it matters: any non-empty string is preapproved; no practice catalog, acreage or cost expectation is bound.
- Fix: resolve the practice against the conservation-practice catalog and persist the field acres with the key.
- Positive regression: a catalog practice preapproves.
- Negative regression: an unknown practice returns `VALIDATION_ERROR` with the catalog as enabling tool.

## F-03 (Medium) Conservation gate only checks `crp_planting`

- Where: `programs.ts:991-995`, `:1469-1479`.
- Why it matters: other compliance violations do not block EQIP.
- Fix: derive `conservationCompliant` from all active conservation violations (or a typed `conservationBreach` predicate) shared with certifications.
- Positive regression: a clean farm preapproves.
- Negative regression: an open wetland/spray violation returns `CONSERVATION_NONCOMPLIANCE`.

## F-04 (High) Eligible-cost basis counts unrelated work orders

- Where: `programs.ts:823-831` (`practiceWorkOrderIds`), `:362-390` (`eqipWorkOrderCostCents`), `:924-940` (work gate).
- Why it matters: any completed field order satisfies the practice-work gate and its expenses inflate the 50% share.
- Fix: filter work orders by the preapproved practice (order kind/effect data) and match only that practice's expense postings; keep the per-acre band as the documented fallback.
- Positive regression: a cover-crop order's cost is shared.
- Negative regression: a harvest order on the same field yields no EQIP cost and no practice-work credit.

## F-05 (Medium) Paid lag is the band minimum while the readout publishes the midpoint

- Where: `programs.ts:147`; `src/farmbench/engine/calibrated-finance.ts:336-341`.
- Fix: use one authority (`eqipReimbursementLagDays()`) for both the definition and the readout.
- Positive regression: `dueDay - applicationDay` equals the published lag.
- Negative regression: the min value cannot silently become the paid lag.

## F-06 (Medium) `allocateExtendedPrograms` is not live

- Where: `src/farmbench/engine/programs.ts:647-679`.
- Why it matters: docs imply pool allocation through it, but the live path mutates `programsState.funds` directly.
- Fix: either route the tool through the allocator or mark the allocator advisory in the docs and remove the stale reference.
- Positive regression: a two-applicant pool exhausts in documented order.
- Negative regression: no payment exceeds the pool.

## F-07 (Low) `fieldInfrastructureServiceFactor` is unused by EQIP

- Where: `src/farmbench/engine/infrastructure-service.ts`.
- Fix: either use it to discount practice condition or remove the EQIP reference from the docs.
- Positive regression: a failed access asset lowers the practice condition.
- Negative regression: a healthy asset leaves the factor at 1.

## F-08 (Low) Dead `program_practice_cost:` basis

- Where: `programs.ts:310-330`; no writer of `programPracticeCostKey`.
- Fix: remove the unreachable basis or add the writer.
- Positive regression: a recorded practice cost is used when present.
- Negative regression: absent marker falls back to work-order cost.
