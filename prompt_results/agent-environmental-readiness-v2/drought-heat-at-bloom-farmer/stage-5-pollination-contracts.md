# Stage 5 — Pollination contracts

Does heat-scaled pollination actually reduce settlement on active contracts?

Verdict: **Functional** (source-verified). Settlement amount not runtime-probed.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Tool/schema | Exposed | Apiary contract tools (`registry-apiary-contracts.ts`). |
| Registration/availability | Reachable | `apiaryToolEntries` (`src/farmbench/tools/registry.ts:199`). |
| Handler | Live | Contract settlement in `src/farmbench/engine/bees.ts:1595-1649`. |
| Engine mutation | Live | `feeFactor` scales settlement (`bees.ts:1644-1649`). |
| Scheduler/Night caller | Live | Nightly apiary system. |
| Persisted state/invariants | Live | Contract settlement fields checked by livestock invariant (per `lat.md/livestock.md`). |
| Observation/alert | Live | `settlementRisk` in `registry-apiary-contracts.ts:213`. |
| Ledger/NAV | Live | Fee settlement credited. |

## Per-stage trace

- `forage = forageIndex({ tMaxC, tMinC, windMs, precipMm, blooming: true, smokeIndex, droughtSeverity })` (`src/farmbench/engine/bees.ts:1627-1635`). This includes the drought desiccation factor and temperature/flight terms, so heat and drought lower it.
- `forageScale = max(0.4, min(1, forage))` (`:1636`).
- `feeFactor = (1 - fallout.feeDockShare) * forageScale * coverage * settlementRiskFactor` (`:1644-1648`).
- `settlementKind` is `delivery` when colonies are fulfilled, else `booking` (`:1649`), with the booking-fee fallback share documented in `lat.md/livestock.md`.

## Notes

- Heat and drought do reduce contract settlement through `forageScale` and through the bloom-spray fallout dock. The floor 0.4 keeps a contract from settling at zero on weather alone.
- No gap specific to this lens was found in the contract settlement path.
