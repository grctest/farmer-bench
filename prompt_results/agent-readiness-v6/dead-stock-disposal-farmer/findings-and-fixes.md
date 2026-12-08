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
- Re-verified: `grep enableDisposalCompounding` over `src` still returns exactly one hit, the declaration at `src/farmbench/engine/livestock-husbandry.ts:54`; its own comment (`:50-53`) now says "Legacy opt-in flag retained for state-format stability. Nightly disposal compounding is always on, so this field is no longer read." `advanceDisposalCompounding` (`:1675-1795`) never consults the flag or the ruleset, `disposalCompoundingNight` is a one-line pass-through (`src/farmbench/engine/finance/lifecycle-night.ts:47-51`, whose comment still claims "realism-gated inside"), and `finance-system.ts:188` calls it unconditionally. `lat.md/livestock-systems.md:79` and `:85` still say the flag gates compounding and that `standard` only gets the preview. (source-verified)
- Fix assessment: **Needs improvement**. The fix is directionally right, but it does not address the authority conflict: the source comment now claims always-on is intentional while lat.md (the implementation map) and the scenario prompt say it is ruleset-gated. Applying the gate blindly would contradict the comment; not applying it leaves the documented `standard` neutrality false.
- Improved fix: first pick the authority. If `standard` neutrality is intended (lat.md:79/:85, prompt section 2), set `enableDisposalCompounding` from the run ruleset where `ExtendedSystemsState` is constructed and return early in `advanceDisposalCompounding` when it is not true; delete the "always on" comment. If always-on is intended, update lat.md and add the active-gate value to the disposal observation slice so an agent can tell it is exposed. Keep `disposalCompoundingPreview` published in both cases and do not consume settlement keys while the gate is off.
- Extra negative regression: with the gate off, no `disposalCompoundedMovementIds` entry is written, so turning `realism_v1` on later (or a save reload) still charges the first stale Night exactly once.

## DS-05 - Compounding lateness is measured from the newest outstanding death, under-pricing older carcasses

- Severity: **Medium**
- Evidence class: source-verified
- File/symbol: `src/farmbench/engine/livestock-husbandry.ts#staleDisposalClock` (lines 1575-1592, especially `const outstandingDeath = Math.max(...outstandingOrdinals)` at 1576).
- Why: when a herd has several outstanding deaths, `daysSinceDeath`/`daysLate` derive from the most recent one. An old carcass plus a fresh death reports the fresh age, so the geometric charge and outbreak probability stay at the minimum late tier even though the oldest carcass is far past the deadline. Partial disposal (one task clears one death, `care.ts:721-743`) makes this common.
- Exact fix: compute `daysLate` per outstanding ordinal (or from `Math.min(...outstandingOrdinals)`) and sum the per-death charges, keeping the per-herd cap; keep the settlement keys per death movement.
- Positive regression: two deaths seven days apart with no disposal produce a charge consistent with the older death, not the newer.
- Negative regression: disposing the older carcass leaves the newer one priced from its own age and still capped at `DISPOSAL_COMPOUND_CAP_CENTS`.
- Re-verified: `staleDisposalClock` still derives `daysSinceDeath`/`daysLate` from `Math.max(...outstandingOrdinals)` (`src/farmbench/engine/livestock-husbandry.ts:1576`, `daysLate` at `:1591`); the observation slice uses the same newest-death day (`src/farmbench/engine/observe-views.ts:1080-1081`). (source-verified)
- Fix assessment: **Valid as written**, with one dependency: `advanceDisposalCompounding` currently posts one herd-level charge and then marks *every* outstanding key settled (`livestock-husbandry.ts:1702,1766-1775`), so a per-death sum must also settle per-death amounts, or a partly-settled herd re-posts for already-charged deaths.

## DS-04 (Medium, scope corrected) - Waste inspection preview is only in the Night passes

- Severity: **Medium**
- Evidence class: source-verified
- File/symbol: `src/farmbench/engine/waste-system.ts#wasteInspectionOutcome` (line 1018), `#sampleWasteDutiesForInspection` (line 828); callers `src/farmbench/engine/automation.ts:436` and `src/farmbench/engine/waste-system.ts:662` (inside `#advanceWasteNightTick`, itself called from `src/farmbench/engine/finance/lending-night.ts:181`).
- Why: the seeded inspection that prices missed duties and spills is invoked only from Night passes - the automation pass and the finance Night waste tick - not from any agent-callable tool. The agent can pay duties but cannot see the sampled exposure, deadlines or enabling action before the liability posts. This is hidden state and material agent friction.
- Exact fix: expose a read-only `get_waste_status` slice returning per-duty due windows, sampled-exposure preview (same inputs as `wasteInspectionOutcome`, no posting), and `enablingTool`; keep the Night passes as the only settlement.
- Positive regression: before Night, `get_waste_status` reports an uncontained spill with the hours remaining and the cleanup tool; after cleanup the preview is clear and no fine posts.
- Negative regression: a preview must never post cash or a notice; only Night settles.
- Correction: the original text said the only live caller is the Night automation pass (`automation.ts:436`). There is a second Night caller: `advanceWasteNightTick` also samples an inspection (`waste-system.ts:662`) for spill/dead-stock duties, and it runs from the finance Night via `lending-night.ts:181`. The finding's core - no agent-callable preview - is unchanged. (source-verified)
- Fix assessment: **Valid**; extend the already-registered `get_waste_status` (`src/farmbench/tools/registry/operations.ts:67`) rather than adding a new tool name, and keep both Night callers as settlement-only.

## New findings (enhancement pass)

## NEW-01 - Cash-clamped compounding consumes the settlement key and permanently forgives the unpaid charge

- Severity: **Medium**
- Evidence class: source-verified
- File/symbol: `src/farmbench/engine/livestock-husbandry.ts#advanceDisposalCompounding` (`:1703-1731` charge clamp, `:1766-1775` key persist).
- Why: `fineCents = Math.min(Math.max(0, cashCents), charge.fineCents)`. When cash is zero (or below the charge) nothing or only part posts, yet every outstanding key is added to `disposalCompoundedMovementIds` afterwards. The debt is neither posted nor accrued, and no later Night re-charges that death, so an agent can deliberately spend cash before Night and escape the compounding charge forever. This is the same root cause as the corpus-wide "cash-capped fines silently forgive the remainder" theme (`prompt_results/_synthesis/03-overlooked-issues.md` section 2, which lists this exact site), but the permanent key consumption makes it stronger than a one-night truncation: a later cash-rich farm never pays it.
- Fix: either post the unpaid remainder to `accounts_payable` (the pattern `src/farmbench/engine/lease-engine.ts:1529-1560` uses) or mark a key settled only for the cents actually collected and keep the remainder chargeable. Prefer a ledger once-key per death movement so re-runs and later Nights agree.
- Positive regression: a farm with 0 cash and one stale carcass ends the Night with cash unchanged, a payable equal to the full charge and no settled key; on a later Night with cash, the remainder posts once and the payable clears.
- Negative regression: a fully paid charge posts once, marks its key settled, and never posts again or leaves a payable.

## NEW-02 - Disposal compounding never escalates: the first late Night is always the minimum tier, then the death is settled forever

- Severity: **Medium**
- Evidence class: source-verified
- File/symbol: `src/farmbench/engine/livestock-husbandry.ts#advanceDisposalCompounding` (`:1683-1703`), `#staleDisposalClock` (`:1591`), `#disposalCompoundCharge` (`:1645-1662`), `#disposalCompoundingPreview` (`:1602-1636`).
- Why: `staleDisposalClock` reports `daysLate = max(1, floor(daysSinceDeath - deadlineDays))`, and the first Night a carcass is stale is the first Night past a 2-3 day deadline, so `daysLate` is exactly 1 (`deadlineDays` 2..3, integer-day ordinals). That Night posts `1_500 * 1.5^1 = 2_250` cents and marks the keys settled; `keys.every(settled)` then skips every later Night. The geometric growth, the 30,000-cent cap and the 0.25 outbreak cap are therefore unreachable on the live path, while `disposalCompoundingPreview` keeps computing the growing would-be charge from the current age - so the preview the standard-ruleset agent sees can be many times what the actual settlement ever charges. The docstring "grows geometrically with days late" (`:1524-1528`) describes the helper, not the loop.
- Fix: decide the semantics. If compounding is nightly, key the guard per (death movement, Night) or post the delta between the current charge and the amount already settled for that death; if one-shot per death, make the preview show the settled tier and drop the growth claim from the docstring and lat.md. In both cases keep the per-death settlement key bounded.
- Positive regression: one carcass left 10 days past the deadline shows a preview and a posted total that agree (either both the cap-tier charge or both the one-shot tier), and no second post appears for the same death.
- Negative regression: disposing at day 1 vs day 10 past the deadline still clears the keys, and the cap/outbreak probability never exceed `DISPOSAL_COMPOUND_CAP_CENTS`/`DISPOSAL_COMPOUND_OUTBREAK_CAP`.

## NEW-03 - Disposal observation's `disposed` flag misstates partial disposal in both directions

- Severity: **Medium**
- Evidence class: source-verified
- File/symbol: `src/farmbench/engine/observe-views.ts` disposal slice (`:1075-1106`, `disposed` at `:1083-1086`, `deathDay` at `:1080-1082`).
- Why: the slice takes `deathDay = max(death ordinals)` and sets `disposed` when *any* `dispose` task exists at or after that day. With two deaths and one disposal task after both, it reports `disposed: true` while `pairedDisposalClear` still leaves one carcass outstanding (the compounding clock keeps charging). Conversely, a disposal recorded between two deaths is ignored because it precedes the newest death, so the slice reports `disposed: false` although the older carcass was cleared. `daysSinceDeath` is also measured from the newest death, mirroring DS-05 in the observation layer.
- Fix: compute the slice from `pairedDisposalClear(deathOrdinals, disposeOrdinals)` and publish `outstandingDeaths`/`oldestOutstandingDays` alongside a boolean that is true only when `remainingDeaths.length === 0`; reuse `deadStockDeadlineHours(severity)` for the oldest outstanding death.
- Positive regression: two deaths, one disposal after both -> `disposed: false`, one outstanding, deadline computed from the older death; a second disposal -> `disposed: true`.
- Negative regression: one death, no disposal -> unchanged false with the newest-death age; the slice stays read-only and bounded by `SALES_SLICE_LIMIT`.

## Enhancement pass summary

- DS-03: Confirmed at `livestock-husbandry.ts:1675-1795` (flag unread; lat.md:79/:85 still claim gating). Severity kept **High** (default-ruleset exposure to an undisclosed charge, complaint and disease seed that the implementation map says is opt-in is materially misleading; the prompt note's Medium understates it). Fix: needs improvement (authority conflict).
- DS-05: Confirmed at `livestock-husbandry.ts:1576`. Fix: valid as written, with the per-death settlement dependency noted.
- DS-04: Corrected - core defect confirmed, caller scope corrected to two Night callers (`automation.ts:436`, `waste-system.ts:662`). Fix: valid.
- NEW-01: New - cash-clamped charge forgives the remainder and consumes the key.
- NEW-02: New - geometric escalation unreachable; preview diverges from posted charge.
- NEW-03: New - observation `disposed` flag wrong for partial disposal.
- Counts: confirmed 2, corrected 1, invalidated 0, superseded 0, needs-runtime 0, new 3.
