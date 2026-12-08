# Findings and fixes - robotic milker

No runtime probe was run. Enhancement pass: all three original findings re-derived from current source; none invalidated.

| ID | Severity | One line |
|---|---|---|
| RM-F01 | Low | Prompt's "set_milking unreachable" seam-gap premise is stale |
| RM-F02 | Low | Wear is 1 point/night regardless of 6 kW load or hours |
| RM-F03 | Low | "Test-only callers" suspicion refuted (no fix) |
| NEW-01 | Medium | The rule's `herdId` is never propagated to the milker effect; an unlinked milker stamps every dairy herd |
| NEW-02 | Low | The `lastMilkDay` stamp without a milk lot suppresses the bulk-tank spoilage clock at sale |

## RM-F01 - Rule reachability (Low)

- Where: `src/farmbench/engine/state/advanced-systems-state.ts#AUTOMATION_RULE_KINDS` (includes `set_milking`) vs the prompt stage 3.
- Re-verified: `set_milking` is in `AUTOMATION_RULE_KINDS` (`advanced-systems-state.ts:371-378`), `set_automation` validates it (`operations.ts:369-376`) and `runNightAutomations` executes the bound asset (`automation.ts:682-739`) (source-verified). The prompt premise is stale; the finding stands.
- Fix: update the prompt/notes; no code change.
- Positive regression: a `set_milking` rule executes with a serviced powered milker.
- Negative regression: without an asset it stays advisory and state is unchanged.

## RM-F02 - Wear model (Low)

- Where: `src/farmbench/engine/automation-assets.ts#useAutomationAsset`.
- Re-verified: wear is exactly `conditionPct - 1` per executed night (`automation-assets.ts:246-269`), with no load or hours term (source-verified).
- Fix (optional): scale wear by `powerKw`/hours.
- Improved fix caution: `useAutomationAsset` is shared by every automation kind; scaling inside it would change wear for all assets and collide with every other automation report. If pursued, add an explicit per-profile wear rate (e.g. `wearPerNight` in `AUTOMATION_ASSET_PROFILES`) and consume it here, leaving the default at 1.
- Positive regression: the milker wears faster than a low-load asset on the same schedule.
- Negative regression: no execution -> no wear; every other asset keeps its current 1/night when its profile has no wear rate.

## RM-F03 - Observation callers (Low, note)

- Where: `src/farmbench/tools/registry/operations.ts`, `src/farmbench/engine/observe-views.ts`.
- Re-verified: live callers exist (`operations.ts:768-769`, `observe-views.ts:3431`); the suspicion is refuted (source-verified).
- Fix: none; record as resolved.

## New findings (enhancement pass)

## NEW-01 - The rule's `herdId` never reaches the milker effect (Medium)

- Evidence class: source-verified.
- Where: `executeAutomationAsset` calls `applyAutomationEffect(state, asset.kind, clock, asset.linkedId)` (`automation.ts:194-199`) - the rule's `herdId`/`fieldId` is used only to select the asset in `assetForRule` (`automation-assets.ts:313-328`), and `autoMilking` scopes on `linkedId` alone (`automation-effects.ts:262-272`). `buyAutomationAsset` does not require `linkedId` for the milker (`automation-assets.ts:146-190`) and `set_automation` requires `herdId` only for `auto_feeder` (`operations.ts:427-433`).
- Why it matters: an agent that sets `set_milking` with `herdId: H1` on an unlinked milker expects H1 to be milked, but the Night effect stamps `missedMilkings: 0`, `lastMilkDay`, `lastMilkYear` on every dairy herd (`scopedHerds` with `linkedId === undefined`). Caller-specified scope is silently ignored (RC3 class), and the one physical milker has no head capacity limit. The same propagation pattern affects other asset effects that ignore rule scope.
- Fix: pass the rule's scope into the effect (`applyAutomationEffect(..., asset.linkedId ?? rule.herdId ?? rule.fieldId)`) or require `linkedId` at purchase for milker/feeder-class assets; add a capacity cap per milker if one unit should not serve unlimited herds.
- Positive regression: `set_milking herdId=H1` on an unlinked milker changes only H1 (H2's `missedMilkings`/`lastMilkDay` unchanged).
- Negative regression: a linked milker behaves exactly as today; no dairy herd means no state change and no wear.

## NEW-02 - The `lastMilkDay` stamp suppresses the bulk-tank spoilage clock (Low)

- Evidence class: source-verified.
- Where: `autoMilking` writes `lastMilkDay`/`lastMilkYear` without creating a milk lot (`automation-effects.ts:273-286`). Milk settlement derives `daysUncollected` from the newest dairy herd's `lastMilkDay` (`tools/livestock/registry-livestock-sales.ts:1132-1147`) and feeds it to `milkSpoilageShare`, which raises the dumped share with hours uncollected in a warm tank (`dairy-operations.ts:579-595`).
- Why it matters: `lastMilkDay` is used as "when milk last entered the tank", but the robot stamps it every night even when no milk was collected. Old milk sitting in a warm tank is then priced as fresh - a hidden-state discount of a real loss. Narrow but real; Low.
- Fix: track the tank's fill timestamp separately (a tank state field set only by a milk-collecting action) and use that for `daysUncollected`; keep `lastMilkDay` for the milking clock.
- Positive regression: milk collected on day 1, robot only stamping afterwards, warm tank sold on day 5 -> spoilage uses day 1, not day 5.
- Negative regression: with no milk in the tank, spoilage stays 0; the missed-milking reset behaves as today.

## Enhancement pass summary

| ID | Original severity | Disposition | Enhanced severity |
|---|---|---|---|
| RM-F01 | Low | Confirmed | Low |
| RM-F02 | Low | Confirmed (fix improved with collision warning) | Low |
| RM-F03 | Low (note) | Confirmed (refutation re-verified) | Low |
| NEW-01 | - | New | Medium |
| NEW-02 | - | New | Low |

Counts: confirmed 3 / corrected 0 / invalidated 0 / new 2. No runtime probe was authorised; all claims are source-verified.
