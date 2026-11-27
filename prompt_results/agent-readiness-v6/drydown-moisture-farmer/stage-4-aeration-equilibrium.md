# Stage 4: Aeration and equilibrium

Trace equilibrium moisture, fan cost, persisted metadata and safe-storage decisions; distinguish advisory estimate from mutation and unsupported profiles.

**Stage verdict: Partially functional** · seed: not probed (source-only) · rulesetId: `standard` (root README default) · opening scenario id: not probed · horizon: 365 days

## Public surface and registration

`manage_storage action=aerate` (storage.ts:977-1010); `aerateGrainLot` (drying.ts:1228); `aerationEquilibriumMoisturePct` (drying.ts:642).

## Evidence matrix

| Gate | Source symbol / check | Evidence class | Result |
|---|---|---|---|
| Exposed | storage.ts#manageStorage:977 | source-verified | Pass |
| Executed | drying.ts#aerateGrainLot:1228 → storage.ts:984 | source-verified | Pass |
| Caller-truth integrity | storage-logistics.ts#storageAirForDay:213-243 | source-verified | Pass — overrides ignored |
| Effective | drying.ts:1268-1281 | source-verified | Pass |
| Observable | airSource + equilibriumMoisturePct | source-verified | Pass |
| Settled/durable | fan cost ledger | source-verified | Pass |
| Dead seam | harvest-moisture.ts#resolveAerationHumidity:323 | source-verified | V31-01 |

## Complete trace

- **Public tool/action and schema:** `manage_storage action=aerate` (M/A/E)
- **Registration and availability predicate:** M/A/E, lot required; insufficient funds returns `INSUFFICIENT_FUNDS`.
- **Handler / dispatcher validation & normalization:** Air resolved from seeded daily weather via `storageAirForDay(input, storageWeather(state, seed))`; caller air overrides ignored (storage-logistics.ts:234 `void overrides`).
- **Engine mutation:** `aerateGrainLot` posts fan cost and updates lot moisture; `withAerationMetadata` persists provenance.
- **Scheduler / Night caller:** No Night caller.
- **Persisted state and invariants:** Aeration metadata persisted and validated.
- **Observation / alert / recovery:** `airSource` discloses weather vs default; unsupported profiles fail with recovery codes.
- **Ledger / NAV settlement:** Fan cost posts once.
- **Evidence class:** source-verified except where a row above says `runtime-probed` or `committed-artifact`

## Findings raised here

- V31-01 — see [findings-and-fixes.md](findings-and-fixes.md).
- V31-03 — see [findings-and-fixes.md](findings-and-fixes.md).

## Limits

Source-derived only. No `bun test`, fixed-seed dispatcher probe, live model provider, or 365-day run was executed; no runtime success is claimed. Committed reference artifacts are dated evidence, not proof of today's runtime.
