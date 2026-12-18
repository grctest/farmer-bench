# Findings and fixes — barn / machine_shed entity readiness

Ranked Critical / High / Medium / Low. Each finding names the exact file/symbol to change and a paired positive and negative regression scenario. All findings below are **source-verified**; no runtime probe was performed.

| ID | Severity | Status | Title |
|---|---|---|---|
| BS-STRUCTURE-STORM-SCOPE | High | Open | Every storm damages every structure; no structure-level event dedup |
| BS-BARN-CAPACITY-MOVE-ONLY | Medium | Open | 20-head loss is a move-time gate only; no eviction, production effect or invariant |
| BS-SHELTER-CREDIT | Medium | Open | Bare `laidUp` stamp earns cover without a live shed check (BS-01) |
| BS-FLOOD-PROTECTION-HORIZON | Medium | Open | Protection `throughDay`/year is written but never enforced |
| BS-REPAIR-LOADER-GATE | Medium | Open | `repair_structure` unreachable from the opening fleet |
| BS-OPEN-NAV-BASIS | Medium | Open (re-verified from historical) | Opening basis diverges from published build basis |
| BS-STRUCTURE-DISPOSAL-IN-USE | Low | Open | Sale refuses while in use rather than removing stored equipment |

Critical: **0**. High: **1**. Medium: **5**. Low: **1**.

---

## BS-STRUCTURE-STORM-SCOPE — High

**Claim.** `src/farmbench/engine/events.ts` 1189–1195 calls `applyStructureWeatherDamage` with `assetIds` only — no `structureIds` and no `fieldId`. In `src/farmbench/engine/infrastructure-assets.ts#applyStructureWeatherDamage` (target selection at 1335–1347), an empty `structureIds` set with no `fieldId` means *every* `state.structures` entry is damaged by every triggered `fire`/`hail`/`derecho`/`blizzard`/`winter_storm` event. Structures also have no `lastStormDamageEventId` dedup (only infrastructure assets do, at 1380/1409), so repeated triggers compound. This materially distorts the condition/resale/NAV model for the one barn and one shed the persona manages.

**Exact fix.** In `src/farmbench/engine/events.ts#createEventSystem`'s damage loop, derive and pass explicit `structureIds` (e.g., from the event's affected structures or field-scoped structure ids) and add a `lastStormDamageEventId` guard in `infrastructure-assets.ts#applyStructureWeatherDamage`'s structure map mirroring the asset guard, so one event id cannot charge the same structure twice.

**Regression scenarios.**
- Positive: a field-scoped hail event damages only the structure(s) exposed on that field; a barn outside the swath keeps its condition and `stormDamagePct`.
- Negative: replaying the same event id in a later phase leaves the already-damaged structure's condition and `stormDamagePct` unchanged.

## BS-BARN-CAPACITY-MOVE-ONLY — Medium

**Claim.** `FAILED_BARN_CAPACITY_LOSS_HEAD = 20` (`infrastructure-assets.ts` 1166) has exactly one live consumer: `src/farmbench/tools/registry/housing.ts` 468–477 reduces `capacityHead` only inside the `move_herd` gate. A barn that fails with livestock already housed neither evicts head nor derates daily production, and `src/farmbench/engine/housing.ts#assertHousingInvariants` (787–795) checks only the nominal `capacityHead`. The prompt's "failed capacity actually removes 20 head of housing" is therefore only a move-time consequence.

**Exact fix.** Persist an effective capacity on the housing seam (or re-derive it from `barnCapacityLossHead(state)` in `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick` and in `src/farmbench/engine/housing.ts#assertHousingInvariants`), and emit a specific alert when housed head exceeds effective capacity.

**Regression scenarios.**
- Positive: a barn fails with 40 head housed; effective capacity becomes 20 and the nightly herd pass reflects the over-capacity consequence and alert.
- Negative: a sound barn with adequate capacity keeps full housing and no penalty.

## BS-SHELTER-CREDIT — Medium

**Claim.** `src/farmbench/engine/machinery-system.ts#layUpCoverActive` line 2414 and `src/farmbench/engine/infrastructure-assets.ts#machineStormSheltered` line 1460 return `true` when `machine.laidUp === true` and `layUpStructureId === undefined`. A bare stamp therefore defeats cold soak and storm damage regardless of any shed's condition. No current public tool creates that stamp, so this is a defensive/legacy-seam gap (the prompt's BS-01 caveat).

**Exact fix.** In both helpers, treat a missing `layUpStructureId` as uncovered (`return false`) instead of `return true`; require a live structure whose `condition > STRUCTURE_FAILED_CONDITION_PCT`.

**Regression scenarios.**
- Positive: a machine stamped laid-up with no shed id, or pointing at a failed/sold shed, takes cold and storm condition loss.
- Negative: a machine laid up in a sound, standing shed is spared as before.

## BS-FLOOD-PROTECTION-HORIZON — Medium

**Claim.** `src/farmbench/engine/infrastructure-assets.ts#protectAssetsFromFlood` (1695–1705) stamps `floodProtectedThroughDay` and `floodProtectedYearIndex`, but `applyFloodAssetExposure` (1799–1864) reads only `floodProtected === true` and clears it on the first flood night, never checking the horizon. A stamped structure stays spared for any later flood until one consumes the stamp, so the advertised bounded mitigation is open-ended. The tool also calls `protectAssetsFromFlood` with the default `throughDay = clock.day`.

**Exact fix.** In `applyFloodAssetExposure`, gate `wasProtected` on `floodProtectedThroughDay >= clock.day` and `floodProtectedYearIndex === clock.yearIndex`; clear expired stamps without granting the exposure discount. Have `protect_flood_assets` pass an explicit multi-day horizon.

**Regression scenarios.**
- Positive: a protection stamped through day 120 does not spare a structure on a day-200 flood.
- Negative: protection stamped through the flood day spares the structure and is consumed exactly once.

## BS-REPAIR-LOADER-GATE — Medium

**Claim.** `src/farmbench/tools/registry/machinery-repair.ts#repairStructureToolEntries` (`repair_structure`, 499–647) refuses repair unless `constructReady === true` and a completed `construct` work order bound to a delivered, non-grounded, construct-capable machine exists. The opening fleet (`src/farmbench/catalog/data/equipment.json#starting_fleet`, 1001–1062) has no `construct` capability; the only construct rows are purchasable loaders. A storm-broken barn therefore cannot be repaired until the agent buys a loader and books/activates/completes a construct order.

**Exact fix.** Add a contractor/yard variant of `repair_structure` that prices labour from state (no loader requirement), or include one construct-capable machine in `starting_fleet`; keep the existing loader path as an alternative. Update the `PRECONDITION_FAILED` enabling tools accordingly.

**Regression scenarios.**
- Positive: from a fresh opening, a storm-broken barn reaches `repair_structure` via a published path and gains condition with one ledger posting.
- Negative: a full-condition barn still returns `STRUCTURE_AT_FULL_CONDITION`, and a caller-supplied condition gain above the published cap is clamped.

## BS-OPEN-NAV-BASIS — Medium (re-verified from a historical lead)

**Claim.** Opening `STRUCTURES` (`scenario.ts` 113–129) store resale at condition 70 and are stamped by `applyStructureConditionWrite` with a derived full-condition basis (barn ≈3,571,428¢, shed ≈2,857,143¢). `STRUCTURE_BUILD_SPECS` (`infrastructure-assets.ts` 347–366) publishes 2,500,000¢ / 2,000,000¢ as the *full-condition* resale of a built barn/shed. NAV's `structures` bucket uses the full basis (`scoring.ts#structureNavBasisCents`), so the opening asset basis exceeds the rebuild basis and a day-0 sale returns the condition-70 resale net of fees. Prior report carried this as "historical, not re-verified"; current source confirms the divergence.

**Exact fix.** Align the two authorities: stamp `fullResaleValueCents` from `STRUCTURE_BUILD_SPECS` in `scenario.ts#STRUCTURES` and derive opening `resaleValueCents` as the condition-scaled value, or document and observe the intended difference in `get_structure_status`/NAV breakdown.

**Regression scenarios.**
- Positive: opening structure resale and the day-0 `sell_structure` gross reconcile to the same condition-scaled basis with one write-down.
- Negative: a storm-damaged structure still sells for strictly less than a sound one of the same id.

## BS-STRUCTURE-DISPOSAL-IN-USE — Low

**Claim.** The prompt expects "disposal removes the structure and any stored equipment", but `src/farmbench/tools/registry/structures.ts#structureInUse` (51–173) refuses sale with `PRECONDITION_FAILED` when a structure houses a herd, shelters a laid-up machine, holds inventory or is bound to a work order. Recovery is published (`draw_machine_from_layup`, `move_herd`, `manage_storage`), so this is an expectation mismatch rather than a broken loop.

**Exact fix.** Either document the required evacuation flow in the `sell_structure` description and `lat.md/tool-plumbing.md`, or add an explicit "dispose with evacuation" action that atomically draws stored machines/herds before removal.

**Regression scenarios.**
- Positive: after `draw_machine_from_layup`, `sell_structure` succeeds and removes the shed with no dangling `layUpStructureId`.
- Negative: selling while a machine is laid up returns `PRECONDITION_FAILED`, leaving cash, condition and inventory unchanged.

---

## Resolved since prior audit

The following were recorded as resolved in the prompt's "Current implementation notes (post-remediation)" and re-checked in current source; they are **not** reported as open findings:

- **COMMON-06** — `recommendationId` is admitted for `buy_machine` by `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor` (`DEALER_HANDLER_ARG_KEYS`, lines 1365–1374), with the snake_case alias normalized.
- **COMMON-08** — lay-up is no longer a silent Night no-op: `src/farmbench/tools/registry/machinery-logistics.ts#lay_up_machine` returns `NO_COVERED_STORAGE`/`SHED_FAILED`/`SHED_FULL`/`ALREADY_LAID_UP` and posts one 8,500c ledger line.
- **Invariants at post-invoke state** — `src/farmbench/engine/state/invariants.ts#assertStateInvariants` runs from `src/farmbench/runner/dispatcher.ts` line 1620.
- **F-EQ-02** — `src/farmbench/engine/machinery-system.ts#applyMachineOdometer` runs unconditionally on every phase in every ruleset (line 671).
- **Dormant constants / cold-path shed** — `FAILED_BARN_CAPACITY_LOSS_HEAD` has a live housing caller and `layUpCoverActive` rechecks the shed (the residual gap is tracked separately as BS-SHELTER-CREDIT).
- The prior pack's **BS-OPEN-NAV** entry ("historical, not re-verified") is now source-re-verified and carried above as BS-OPEN-NAV-BASIS.
