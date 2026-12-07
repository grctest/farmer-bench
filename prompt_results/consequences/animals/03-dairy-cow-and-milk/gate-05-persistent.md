# Gate 5 — Persistent

## Trace tuple

| Element | Detail | Source symbol | Evidence |
|---|---|---|---|
| Tick persistence | SCC, mastitis, missed, tank, components, lactation | `livestock-tick.ts:1766-1777` | source-verified |
| Withdrawal | absolute-tick clock | `livestock-health.ts:174` | source-verified |
| Milk hold | `milkHoldUntilTick` absolute tick | `livestock-reportable.ts:159-198` | source-verified |
| Dry-off/rebreed clocks | persisted lactation day / daysSinceBirth | `shouldDryOff` (`dairy-operations.ts:1000`), `rebreedingStatus` (`:1266`) | source-verified |
| Colostrum year reset | neonatal counters only | `resetColostrumForYear` (`livestock-nutrition.ts:390`) | source-verified |
| Movement stamps | carried to replacement herd | `migrateHerdHealthStamps` (`livestock-movements.ts:729`) | source-verified |

## Verdict

Functional. SCC, hold, withdrawal, lactation and dry-off clocks are persisted and absolute-day/tick keyed; a birth resets lactation/SCC but not a residue or quarantine gate.
