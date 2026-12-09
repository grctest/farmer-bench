# The feed-hazard auditor farmer

## Verdict

Playable with manual fallback - storage, feed, TMR and inspection tools exist, but Guided Farm offers only a feed shortcut that cannot choose a lot or quantity, and the feed-safety quarantine action is absent from the exported schema, so screening and recovery are Manual work.

## Player loop

Inspect the active feed lot and stored grain (moisture, wet-holding clock, mycotoxin suspicion, copper mismatch), refuse or avoid dangerous lots, choose a safe ration, mitigate stored grain (dry/aerate), and watch herd condition and mortality before the damage compounds.

## Required actions

- Orientation: `get_herd_status`, `get_welfare_report`, `get_storage_status`, `get_observation`, `manage_livestock action=inspect`
- Feed: `manage_livestock action=feed` (`inventoryLotId`, `quantityKg`, `components`, `rationId`, `transitionDays`, `moldRisk`)
- Feed-safety hold: `manage_livestock action=manage_feed_safety` (schema gap)
- Storage mitigation: `manage_storage action=dry|aerate`
- Ration: `mix_tmr`
- Condition/mortality reads: `track_condition`, `get_welfare_report`

## UX coverage

| Action | Guided Farm | Manual | AI | Gap |
| --- | --- | --- | --- | --- |
| Storage status / assay | No | Yes | Automated | No storage or mycotoxin card |
| Inspect active feed lot | No | Yes | Automated | Output is inbox text only |
| Feed a herd | Partial | Yes | Automated | No lot picker or kg input in Guided |
| Refuse hazardous lot | No | Partial | Partial | `manage_feed_safety` action is not in the exported schema |
| Dry / aerate grain | No | Yes, structure and lot fields | Automated | No structure picker or moisture preview |
| Mix TMR | No | Yes | Automated | Component lot ids are free text |
| Condition / mortality watch | No | Yes | Automated | No trend view before head loss |
| Quarantine / disposal | No | No | No | No public lot-hold action is exposed |

## Critical gaps

- No storage or feed-safety actions exist in the Guided catalog; feed is the only entry, and it submits without `inventoryLotId` or `quantityKg`, so the handler rejects with `INSUFFICIENT_INVENTORY` or `VALIDATION_ERROR`.
- The feed-safety action that quarantines a hazardous lot is documented in the tool description but missing from the exported schema key set (F3). A schema-conforming UI cannot send it; the player can only avoid the lot.
- `FEED_HAZARD_LOT` has no alert projection (F4), so a hazardous active lot may not appear in alerts at all.
- There is no physical hold/disposal screen, and the UI does not say whether one exists; `manage_storage` mitigation is the only recovery path shown.
- Lot ids are not pickable: inventory is aggregated by product in `HoldingsCard`, and `TurnContext` has no lot-level list. The player must read raw inbox JSON to find a lot id.
- Hazard evidence (mycotoxin index, moisture, wet-holding days, copper mismatch) is spread across `get_storage_status`, inspect and Night notices; there is no single dashboard or clear-before-feed banner.
- No seed input in either human form; the AI cockpit cannot be given this screening policy.

## Recommended UX

- Add a Feed-safety card: active lot, assay (mycotoxin/moisture/copper), hazard banner, days wet, condition/mortality trend, and Refuse / Choose another lot / Dry / Aerate buttons.
- Build a Feed dialog with a lot picker (product, kg available, assay), kg input, components multi-select, transition days and a mold-risk read that is visibly engine-derived.
- Surface hazard alerts and the enabling action in Guided Farm.
- Add a storage table (structure, crop, moisture, temperature, risk) with dry/aerate actions and a projected outcome.
- Add lot-level inventory to `TurnContext` and a reusable lot picker.

## Priority

P1: feed dialog with lot picker and hazard dashboard. P2: storage mitigation flow and alert projection. P3: condition/mortality trend and seed input.

## Acceptance script

1. Start a farm with stored grain and a herd; open Manual.
2. Run `get_storage_status`; confirm moisture, temperature and risk are readable.
3. Run `manage_livestock action=inspect` on a herd; confirm the active lot and components.
4. Feed a safe lot with `inventoryLotId` and `quantityKg`; confirm reserves and health change.
5. Try to feed a suspect (high-moisture/moldy) lot; confirm the refusal names the hazard and enabling tool, and state is unchanged.
6. Run `manage_storage action=dry` on the suspect lot; confirm moisture falls and a later feed is accepted.
7. Advance ticks and confirm condition/mortality notices appear before irreversible loss. Record that Guided feed cannot select a lot.

## Core dependencies (out of scope)

- F3 remains open: `manage_livestock`'s exported schema has no `feedSafetyAction` and the description omits `manage_feed_safety`.
- F4: `FEED_HAZARD_LOT` has no alert projection.
- `moldRisk` is max(assay, caller) after the remediation; assay thresholds and spoilage factors are engine rules.
