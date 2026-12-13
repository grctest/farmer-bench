# Stage 5 - Effect on persisted state

**Verdict: Partially functional.** The 2 kg/head draw is real and value-conserving, but the feeder bypasses feed-safety gates (AF-M5) and has no Night replay marker (AF-L5).

## Evidence matrix

| Gate | Result | Evidence class | Evidence |
|---|---|---|---|
| `auto_feeder` branch dispatches | Pass | source-verified | `src/farmbench/engine/automation-effects.ts#applyAutomationEffect` (801-847) -> `autoFeed` (808-809) |
| Published draw | Pass | source-verified | `#AUTO_FEED_KG_PER_HEAD = 2` (57), used at 110 and 163 |
| Real inventory source | Pass | source-verified | draws from `state.inventory` kg lots in `#FEED_PRODUCTS` priority order (47-54, 114-142) |
| Herd/lot mutation | Pass | source-verified | lot quantity and value reduced (136-140); herd `feedReserveKg`/`feedReserveValueCents` increased (156-169); empty lots dropped (170) |
| Value conserved | Pass | source-verified | prorated `takenCents` is subtracted from the lot and added to the reserve (128-140, 164-166); NAV sums both (`src/farmbench/engine/scoring.ts:806-813`), so the transfer does not double count |
| Partial delivery reported | Pass | source-verified | `deliveryShare` scales reserve kg (143-144, 161-163) |
| Not just a message | Pass | source-verified | persisted `inventory` and `livestock` arrays returned (171-172) |
| Downstream consumption | Pass | source-verified | reserve is consumed by `src/farmbench/engine/livestock-tick.ts` (415, 540, 683-700) and booked `feed`/`inventory` when eaten |
| Feed safety respected | **Fail** | source-verified | `autoFeed` does not call `feedSafetyAssay`/`isLotQuarantined`; the manual path does (`src/farmbench/tools/livestock/registry-livestock.ts:564,697`; `src/farmbench/engine/livestock-sale-gate.ts:174-177`) |
| Replay idempotent | **Partial** | source-verified | no once-key or day lot id; contrast `autoGrainDrying` (`automation-effects.ts:726-736`) which refuses a replayed Night |

## Trace

`executeAutomationAsset` -> `applyAutomationEffect(state,'auto_feeder',clock,asset.linkedId)` -> `autoFeed`:
1. No link -> `AUTOMATION_NO_HERD` note, state unchanged (94-105).
2. Scope herds to `linkedId` (107); total head (108); required 2 kg/head (110).
3. Walk feed products/lots, take kg, move prorated value (114-142).
4. No delivery -> `AUTOMATION_NO_FEED` (145-155).
5. Add reserve kg/value per herd (156-169), return new state (171-179).

## Defects

- **AF-M5 (Medium):** a quarantined or contaminated feed lot can be fed automatically. Fix: in `autoFeed`, skip lots where `isLotQuarantined(lot)` or `feedSafetyAssay(lot) === 'contaminated'`, and surface an `AUTOMATION_FEED_HELD` note with `enablingTool: manage_livestock`. Positive regression: a held lot is untouched and the note names the release action. Negative: a safe lot is drawn normally.
- **AF-L5 (Low):** add a Night-derived once marker (e.g. a reserved lot id or a ledger once key) so a replayed Night cannot draw a second ration.
