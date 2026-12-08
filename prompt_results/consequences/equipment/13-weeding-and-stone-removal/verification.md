# Verification — weeding and stone removal

All checks source-derived; runtime not re-probed.

| # | Claim | Check | Result |
|---|---|---|---|
| V1 | Opening stone load is seeded from soil texture | `scenario.ts:713` → `initialStoneLoadForTexture` (`soil-grading.ts:243`), bounded 0..3 | Pass (source-verified) |
| V2 | Stone load is a persisted, invariant-bounded field scalar | `state/field-state.ts:184`; `invariants-foundation.ts:60-64` | Pass (source-verified) |
| V3 | Stone pick reduces load once per pass | `crop-operations.ts:1926`; zone path `zone-commit.ts:154-164` (final zone only) | Pass (source-verified) |
| V4 | Stone load drives harvest dockage | `crop-completion-harvest.ts:692-708` (`stoneBruiseDockagePct` × sensitivity) | Pass (source-verified) |
| V5 | Stone load drives harvester damage and repair | `:267-317` (`stoneDamageProbability`, 8,500¢ × load, condition −1..6%) | Pass (source-verified) |
| V6 | Weed pass settles the seedbank scalar | `crop-operations.ts:1678,1694` → `mechanicalSeedbankAfter` | Pass (source-verified) |
| V7 | Rejected tool still spreads seed and injures stand | `:1673-1690` (failed seedbank path, `sprayDamage` +0.08/0.15) | Pass (source-verified) |
| V8 | Implement resolution uses persisted fleet, not caller string | `weedToolForOrder` (`application-constraints.ts:997-1022`) | Pass (source-verified) |
| V9 | Resistance stamp accrues and spreads via shared equipment | `crop-operations.ts:208,234`; `resistanceStampAfterPass` (`:1842`); `crossFieldResistanceUplift` (`:1880`) | Pass (source-verified) |
| V10 | Species-level seed return reaches state | `weedSeedBankEntryAfterControl` has no caller | **Fail** → F13-2 |
| V11 | Stone pick is conditioned by wet/frozen soil | `crop-operations.ts:1922-1945` reads neither saturation nor temperature | **Fail** → F13-1 |

## Year-boundary assertions (source-derived)

- `field.stoneLoad` and `field.weedSeedbank` are persisted `FieldState` scalars; year rollover does not reset them (they are not part of any annual `normalizeWater`-style reset).
- `weedResistance` stamps are persisted per field and survive rollover.
- `compaction` is a persisted field scalar; `deepCompactionCarryover` (`soil-grading.ts:158`) applies an annual persistence factor rather than clearing it.

## Replay idempotency

- Zone commits are guarded by `order.committedZones` so a stone class drops only on the final zone (`zone-commit.ts:157-159`).
- Work-order completion is the settlement authority; a replay of the same order id is not re-settled by the scheduler.

## Not verified

- Multi-season seedbank trajectory for seeds 1/2/3 (requires 730-day runs).
- Whether a zone-based stone order and a completion-path stone order can both decrement the same field in one pass (needs a runtime probe).
- Implement purchase pricing and tractor-compatibility rejection beyond the catalog.
- No tests, lint, typecheck, `lat check` or providers were run.

## Enhancement pass

Re-verified against current source (source-verified evidence class only; runtime not re-probed):

- F13-1: `crop-operations.ts:1922-1945` (stone pick reads only load + trample) vs `:1947-1986` (mulch reads saturation/temperature and adds compaction). Confirmed. The fix was improved to avoid a second condition/wear write, which would double count the machinery tick (`scheduler/index.ts:2384-2387`).
- F13-2: `weedSeedReturnShare`/`weedSeedBankEntryAfterControl` at `application-constraints.ts:1759,1774,1784`; grep over `src/farmbench` finds no other caller. Confirmed.
- F13-3: `weedPassTimingOutcome` (`application-constraints.ts:1053`) is booked into `sprayDamage` at `crop-operations.ts:1699-1706`, but `observe-views.ts:2148-2161` already projects `hoeInjuryRisk`; the projection omits `operatorSkill` and the failed-tool injury at `crop-operations.ts:1673-1690` has no notice. Corrected scope, same Low severity.
- F13-4: `initialStoneLoadForTexture` is called only at `scenario.ts:713`; `stoneLoad` writes exist only at `scenario.ts:713`, `zone-commit.ts:162` and `crop-operations.ts:1926,1935`. Confirmed.
- NEW-01: `fieldForParcel` (`land-auctions.ts:51-70`) creates fields without `stoneLoad`; `stoneLoad` is optional with no default (`field-state.ts:184`); consumers coalesce to 0 (`crop-completion-harvest.ts:268,692`).
- NEW-02: zoned weed/stone/mulch effects (`zone-commit.ts:129-165`) diverge from the completion path (`crop-operations.ts:1609-1709,1922-1986`) because `scheduler/index.ts:2389-2398` skips whole-field completion for zoned C-owned ops.
- Gate 6's citation of `weedManagementAlerts` was corrected from `observe-alerts.ts:1404` (a potato/pumpkin handling-risk alert) to its definition at `observe-alerts.ts:2107`.

Queries used: `grep stone_pick crop-operations.ts`; `grep weedSeedReturnShare|weedSeedBankEntryAfterControl|... application-constraints.ts`; `grep stoneLoad src/farmbench/engine`; `grep weedSeedBankEntryAfterControl src`; reads of `crop-operations.ts:1590-1729,1910-1999`, `zone-commit.ts:1-180`, `crop-completion-harvest.ts:255-329,680-724`, `observe-views.ts:2125-2179`, `observe-alerts.ts:1380-1419,2095-2154`, `soil-grading.ts:225-399`, `application-constraints.ts:895-1005,1040-1109,1735-1814`, `land-auctions.ts:40-160,300-429`, `field-state.ts:160-204`.

Evidence-class summary: all enhancement-pass claims are source-verified; none are runtime-probed (no probe authorized), committed-artifact or historical. Not re-verified: multi-season seedbank trajectories, zone/completion interaction at runtime, and auction-field stone behaviour under an actual run.
