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
