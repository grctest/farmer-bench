# Stage 4 — Holding temperature and relative humidity (flower cooler)

**Intent.** Persisted cooler setpoints; a `coolBunches`-equivalent entry gate; no reuse of grain-moisture logic.

| Gate | Current source | Result |
|---|---|---|
| Setpoints | `holdFlowers` derives `holdingTempC`/`holdingRhPct` from catalog grain-handling profile (`holdingSource:'catalog'`) and ignores caller overrides | Partial (lot-level, F-C5) |
| Storage location | values written on `lot.storageQuality`, not on a cooler asset | Fail (F-C5) |
| Wrong-logic check | grain-bin moisture/silo heating/root-cellar humidity are not misapplied to flower lots — correct scoping | Pass |

**Evidence matrix:** derivation from catalog (storage.ts 1069-1083) [source-verified Pass]; ignored caller args (1084-1091) [source-verified Pass]; lot-level storage [source-verified F-C5].

**Findings:** F-C5 (Medium). Setpoints are state/catalog-derived, but there is no cooler asset to hold or correct them. **Regression:** + (post-fix) warmer-than-target hold visible and correctable on the cooler; - caller `holdingTempC` override ignored.
