# Verification — 42 bin/silo steward

Method: manual source trace only (read/glob/grep). No bash/tests/lint/typecheck/lat check/scripts/providers. Runtime not re-probed; future probe: operator-chosen seed, single ruleset, standard opening, 365 days.

## Trace verified
TOOL_REGISTRY (registry.ts:584) → providerVisibleTools/availableToolsForState → validateToolArgs → invokeTool (dispatcher.ts:967) → storage/infrastructure/logistics handlers → engine (storage-logistics, drying, crop-quality, infrastructure-assets, elevator, markets) → Night (market-system createMarketSystem shrink/heating/wet clocks; agronomy advanceStoredCropQuality for root/flower) → observation (get_storage_status, buildObservation alerts) → ledger (postLedgerEntry) → scoring/invariants (assertStateInvariants + assertBinEntryState invariants.ts:205).

## Caller checks (grep, source-verified)
- binPrepSpoilageMultiplier: sole caller market-system.ts:511 (passes storedQuantity). binPrepStampMatchesYear: storage.ts prep/status + multiplier.
- aerateGrainLot: storage.ts aerateStorage only (fan cost forced). grainNightShrinkLoss: market-system.ts:553 via drying.ts wrapper.
- advanceWetHoldingClocks: market-system.ts:407. siloHeatingRisk: market-system, drying readout, infrastructure-assets heating event.
- failedStorageSpoilageFactor: market-system.ts:519, storage.ts:1831 (fresh intake only — move omission is H-42-1R).
- advanceStoredCropQuality: agronomy Night (root/forage/flower); market-system skips root lots explicitly.
- transferGrainLot: storage.ts move + store transfer. binMixingDecision: store fresh (:2031) only in tools; binMixingSpreadPct in Night pricing.

## Not verified
Runtime outcomes, double-downgrade ordering (L-42-1), repeated-cycle profitability, 365-day completion.

## Verdict restated
Partially functional; Technical: Partially supported; Economic: Not established.
