# Stage 6 — Harvest

Drive `harvestZone` per planned zone; does each planted zone settle a harvest?

**Verdict: Partially functional.** `harvestZone` settles one zone correctly, but the commit path
can mark a zone committed without harvesting it: `applyZoneDECommit` returns state unchanged
for a not-ready or PHI-blocked zone (`crop-zone-commit.ts:438-447`) after the zone bit was
already set, with no settlement-time notice.

## Evidence matrix

| Gate | Result |
|---|---|
| Exposed | `harvestZone` (`crop-zones.ts:991`). |
| Reachable | `crop-zone-commit.ts:488` per completed zone. |
| Executed | On zoned harvest order completion. |
| Effective | Gates: stand exists, mature, PHI clear, not failed (`crop-zones.ts:1009-1032`). |
| Observable | Zone lot + zone history returned; lot into inventory. |
| Settled | `writeZones` + `mirrorHarvestZoneHistories` (`crop-zone-commit.ts:501-506`). |
| Repeatable | Guarded by commit bits, but see F10-01. |

## Stage trace

- **Tool/schema:** `harvest_crop` with zone scope.
- **Registration/availability:** field-work domain; zones present.
- **Handler:** `harvestZone`.
- **Engine mutation:** clears that zone's stand, mints a lot, adds residue scaled by
  `zoneAcres/field.acres` (`crop-zone-commit.ts:520-535`).
- **Scheduler/Night caller:** scheduler zone-complete loop.
- **Persisted state/invariants:** inventory lot, zone history, residue.
- **Observation/alert:** none at settlement for a skipped zone (F10-01).
- **Ledger/NAV:** inventory lot value.
- **Source symbols:** `crop-zones.ts#harvestZone`, `crop-zone-commit.ts#applyZoneDECommit`.
- **Evidence class:** source-verified.

If `isZoneHarvestReady` is false at commit (e.g. the order was booked for all zones when none were
ripe, `registry-work-order-harvest.ts:724-725`), the zone is still committed by
`applyZoneCompletion` (`scheduler/index.ts:1064`) and the harvest effect is silently skipped.
