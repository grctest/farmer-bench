# Stage 5: Effect on persisted state

**Stage verdict: Fully functional** (with one Medium species-scope finding) — evidence class **source-verified** (no runtime probe was performed).

The `auto_feeder` branch of `applyAutomationEffect` runs `autoFeed`, which draws real feed lots from inventory and credits the linked herd's feed reserve at 2 kg/head. It is not a message-only effect.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | `AUTOMATION_ASSET_EFFECTS.auto_feeder = 'night_effect'` (automation-assets.ts lines 708–720); `get_automation_status.assetEffects` republishes it. |
| Reachable | PASS | Reached from `executeAutomationAsset` → `applyAutomationEffect(state, 'auto_feeder', clock, asset.linkedId, seed)` (automation.ts lines 236–242; automation-effects.ts lines 1009–1012). It still requires a linked herd and a purchased asset (stages 2–4). |
| Executed | PASS | `autoFeed` (automation-effects.ts lines 105–211) walks `FEED_PRODUCTS`, filters by `productId`, `unit === 'kg'`, quarantine and assay, decrements lot quantity and value, then maps the linked herd's `feedReserveKg`/`feedReserveValueCents`. |
| Effective | PASS | The downstream read is live: `herdHasTickReserves` compares `feedReserveKg` with `head × daily_feed_kg_per_head / 4` each tick (livestock-tick.ts lines 393–441) and `feedOk` drives health/penalty handling; `updateLivestock` consumes the reserve (livestock.ts lines 230–334). |
| Observable and recoverable | PASS | `AUTOMATION_FEED_DELIVERED` (kg delivered) and `AUTOMATION_FEED_HELD` (held/contaminated lot ids with `manage_livestock`) are appended as notices. |
| Settled and durable | PASS | Inventory value falls by exactly the value moved; `feedReserveValueCents` rises by the same amount (integer-rounded), and both are in the inventory NAV sum (scoring.ts lines 771–779). No cash or ledger entry is created, so the transfer is NAV-neutral. |
| Repeatable and economical | PARTIAL | Repeats nightly; no once-key is needed because each Night consumes real inventory. Economics are in stage 12. |

## Trace

`src/farmbench/engine/automation-effects.ts#autoFeed` (105–211):

1. No link → `AUTOMATION_NO_HERD` with `enablingTool: 'set_automation'`, state unchanged (106–118).
2. `herds = scopedHerds(state, linkedId)`, `head = Σ max(0, herd.head)`; head ≤ 0 → no notes, no change (119–121).
3. `requiredKg = head × AUTO_FEED_KG_PER_HEAD` (line 122), with `#AUTO_FEED_KG_PER_HEAD = 2` (line 66).
4. Draw across `#FEED_PRODUCTS` (`tmr-ration`, `cattle-grain`, `layer-ration`, `hay`, `silage`, `soy-meal`, lines 56–63); a quarantined lot (`isLotQuarantined`) or a `contaminated` assay (`feedSafetyAssay`) is recorded in `heldLotIds` and never drawn (127–159).
5. Value is moved, not copied: `takenCents` is the lot's full value or a proportional rounded share (148–157), preventing the delivered kilograms from being counted twice in NAV.
6. `deliveredKg = requiredKg - remaining`; nothing delivered → `AUTOMATION_FEED_HELD` if lots were held, else `AUTOMATION_NO_FEED` (170–185).
7. Per linked herd: `feedReserveKg += 2 × herd.head × deliveryShare`, `feedReserveValueCents += round(valueTaken × herd.head / head)` (186–199).
8. Zero-quantity lots are dropped (200); one `AUTOMATION_FEED_DELIVERED` note reports the rounded kilograms (201–210).

## Entity-specific checks from the prompt

- `AUTO_FEED_KG_PER_HEAD = 2` kg/head delivered from real inventory: yes.
- Mutates real inventory/herd state rather than publishing a message: yes.
- A held or contaminated lot is not drawn: yes (also covered by the checked-in `automation-effects-model` test, as a committed artifact).
- Downstream named read: inventory −2 kg/head against herd reserve +2 kg/head, then `herdHasTickReserves`/`updateLivestock`.
- Failed/no-input Night: no inventory or reserve change, no wear (`didWork` false).

## Findings

- **AF-M3 (Medium)** — the 2 kg/head draw is species-agnostic. Catalog daily feed is 0.11 kg/head for layers and broilers, 2 for sheep, 2.5 for swine, 10–12 for beef/feedlot and 22 for dairy (`src/farmbench/catalog/data/animals/animals.json`). For a 60-layer flock the feeder delivers 120 kg/night against a 6.6 kg/day requirement (about 18×), and the herd reserve has no cap, so value is locked into an ever-growing reserve. The profile has no `targetSpeciesIds` and `autoFeed` neither reads the species requirement nor caps delivery at it.

Back to the [pack index](README.md).
