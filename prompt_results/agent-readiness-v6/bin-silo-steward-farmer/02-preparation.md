# Stage 2 — Preparation

Tool: `manage_storage action=prep_bin` (storage.ts:1763 → prepBin :513-673), also action=bait/bin_prep_status.

| Element | Evidence (source-verified) |
|---|---|
| Schema/registration | manage_storage M/A/E; prepBin reads structureId (stringArg — alias structure_id not read here, contrast other actions), baited boolean validated (:586-589, default true) |
| Reachable gates | Structure exists, capacityUnit=bu (:532-541); **already-prepped short-circuit (:542-565): if lastBinPrepYearIndex==current year and day is a safe integer → OK cost 0 alreadyPrepped, regardless of elapsed>180d, occupancy, or requested baited value** (response baited = structure.binBaited ?? true); empty gate occupiedBu > max(1,capacity×0.02) → VALIDATION_ERROR (:569-585) where occupiedBu=storedQuantityInStructure sums lot.quantity regardless of unit; cash ≥ BIN_PREP_COST_CENTS 2500 (:590-599); owner hours +2 vs 16h wellbeing cap if seam present (:600-612) |
| Executed/mutation | Posts storage/cash ledger 2500 (:613-629), stamps lastBinPrepYearIndex/Day + binBaited, deducts cash, adds workedHoursToday (:630-672). Once per year effectively (short-circuit) |
| Night caller | createMarketSystem Night: prepMultiplier = binPrepSpoilageMultiplier(structure, clock, binQuantities[structure]) × failedStorageSpoilageFactor (market-system.ts:510-520). Multiplier (storage-logistics.ts:666-696): unprepped 1.0 if absent/stale/cross-year/future (binPrepStampMatchesYear :633-659, same-year + ≤180d) or if storedQuantity ≤ max(1,2% capacity); else baited 0.45 / prepped 0.6 |
| Persisted | structure.lastBinPrepYearIndex/Day/binBaited (optional seam) |
| Observation | bin_prep_status + stampMatchesYear; binPrepFreshDaysRemaining helper exists but not surfaced in status payload |
| Ledger/NAV | −2500 cash once; benefit via reduced Night shrink quantity/value |
| file:symbol | storage.ts#prepBin (in storageToolEntries); storage-logistics.ts#BIN_PREP_COST_CENTS:341/#binPrepSpoilageMultiplier:666/#binPrepStampMatchesYear:633; market-system.ts createMarketSystem Night |
| Evidence | source-verified |
| **Gate verdict** | **Partial** — M-42-3 transformed: empty-fraction now also in Night multiplier when caller passes quantity (only caller market-system does), but prep **cannot be refreshed within the same year after 180 days** (short-circuit returns OK/0 while multiplier already expired), and alreadyPrepped response can claim baited=true by default. Arithmetic: prep day 10, day 300 same year → elapsed 290>180 → multiplier 1.0, prepBin still alreadyPrepped |
