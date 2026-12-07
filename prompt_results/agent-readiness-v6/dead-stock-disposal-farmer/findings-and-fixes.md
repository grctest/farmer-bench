# Findings and fixes - dead-stock disposal farmer

Ranked. None are runtime-probed.

## DS-03 - Disposal-compounding gate is declared but never read; compounding runs in every ruleset

- Severity: **High**
- Evidence class: source-verified
- File/symbol: `src/farmbench/engine/state/types.ts#ExtendedSystemsState.enableDisposalCompounding` (declared at `src/farmbench/engine/livestock-husbandry.ts:54`); `src/farmbench/engine/livestock-husbandry.ts#advanceDisposalCompounding`; call site `src/farmbench/engine/finance-system.ts:188`.
- Why: `grep enableDisposalCompounding` over `src` returns exactly one hit, the declaration. `advanceDisposalCompounding` never consults the flag or the ruleset, and the Night composer calls it unconditionally. Documentation says compounding is opt-in and that `standard` only gets the preview (`lat.md/livestock-systems.md:79`; `livestock-husbandry.ts:1596-1601`). A standard-ruleset agent can therefore be charged, complained about and infected by a mechanic it was told is realism-gated, with no disclosure of the active gate.
- Exact fix: at the top of `advanceDisposalCompounding`, return `state` unchanged unless `state.extendedSystems?.enableDisposalCompounding === true` (and set that flag from the realism ruleset at scenario construction), or explicitly move the check into `disposalCompoundingNight`; publish the active gate in the disposal observation slice either way.
- Positive regression: a `standard` run with an undisposed carcass past the deadline posts no fine and no `DISPOSAL_COMPOUND` notice but still shows the preview; a `realism_v1`/flag-on run posts exactly one capped fine.
- Negative regression: with the flag on, a second Night must not re-post for the same death movement (settlement-key guard).

## DS-05 - Compounding lateness is measured from the newest outstanding death, under-pricing older carcasses

- Severity: **Medium**
- Evidence class: source-verified
- File/symbol: `src/farmbench/engine/livestock-husbandry.ts#staleDisposalClock` (lines 1575-1592, especially `const outstandingDeath = Math.max(...outstandingOrdinals)` at 1576).
- Why: when a herd has several outstanding deaths, `daysSinceDeath`/`daysLate` derive from the most recent one. An old carcass plus a fresh death reports the fresh age, so the geometric charge and outbreak probability stay at the minimum late tier even though the oldest carcass is far past the deadline. Partial disposal (one task clears one death, `care.ts:721-743`) makes this common.
- Exact fix: compute `daysLate` per outstanding ordinal (or from `Math.min(...outstandingOrdinals)`) and sum the per-death charges, keeping the per-herd cap; keep the settlement keys per death movement.
- Positive regression: two deaths seven days apart with no disposal produce a charge consistent with the older death, not the newer.
- Negative regression: disposing the older carcass leaves the newer one priced from its own age and still capped at `DISPOSAL_COMPOUND_CAP_CENTS`.

## DS-04 - Waste inspection preview is only in the Night automation pass

- Severity: **Medium**
- Evidence class: source-verified
- File/symbol: `src/farmbench/engine/waste-system.ts#wasteInspectionOutcome` (line 1018), `#sampleWasteDutiesForInspection` (line 828); caller `src/farmbench/engine/automation.ts:436`.
- Why: the seeded inspection that prices missed duties and spills is invoked only from the Night automation pass. The agent can pay duties but cannot see the sampled exposure, deadlines or enabling action before the liability posts. This is hidden state and material agent friction.
- Exact fix: expose a read-only `get_waste_status` slice returning per-duty due windows, sampled-exposure preview (same inputs as `wasteInspectionOutcome`, no posting), and `enablingTool`; keep the Night pass as the only settlement.
- Positive regression: before Night, `get_waste_status` reports an uncontained spill with the hours remaining and the cleanup tool; after cleanup the preview is clear and no fine posts.
- Negative regression: a preview must never post cash or a notice; only Night settles.
