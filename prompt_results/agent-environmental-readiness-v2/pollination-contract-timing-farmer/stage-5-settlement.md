# Stage 5 — Settlement (pollination-contract timing)

**Intent.** Does aligned flowering pay the full fee?

**Source-verified chain.** `bees.ts:1453-1582` settles at `contract.endDay` on a night tick. `deliveredColonyIds` (`:1462-1486`) requires: a seam to a field, a stand not `failed`, `pollinationSensitivity(cropId) > 0`, flowering by `stage === 'flowering'` or `stageForGdd` (`:1468-1479`), `bloomOverlapDays > 0`, and a live healthy colony. `fulfilledColonies` drives `coverage = min(1, fulfilled/requiredHives)` (`:1520-1523`); `feeFactor = (1-beekeeperDock)*forageScale*coverage` (`:1524`); `settlementCents = round(feeCentsPerHive * fulfilledColonies * feeFactor)` (`:1526-1530`). Result is `status:'settled'`, `settlementKind:'delivery'`, `deliveryBasis` text and cash posted to `contractor_expense/cash` (`:1591-1609`). `withDerivedApiaryStanding` updates buyer standing (`:1586-1590`).

**Verdict:** real settlement with strict bloom gating. A contract cannot pay a full delivery fee unless the crop actually flowered inside the window — the older "full fee without flowering" gap is resolved in current source.
