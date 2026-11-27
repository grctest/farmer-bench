# Stage 5 — Nightly decay and grade/spoilage

Verdict: **Not functional**. The nightly quality helper is live for grain and forage only; there is no bunch-decay curve, no temperature/RH input and no persisted grade slide from cool to warm holding.

## Seven gates

| Gate | Result | Basis |
|---|---|---|
| Exposed | Fail | No bunch-decay tool or profile |
| Reachable | Fail | No flower lot with a holding band |
| Executed | Fail | No nightly bunch-decay caller |
| Effective | Fail | No grade change from a warm hold |
| Observable and recoverable | Fail | No spoilage-risk readout |
| Settled and durable | Fail | No decayed grade persisted |
| Repeatable and economical | Fail | No second-night progression |

## Evidence matrix

| Claim | Source symbol (file:line) | Observed behavior | Class |
|---|---|---|---|
| Nightly stored-quality helper is live | `src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality:935` | Requires `storageQuality.storability`; grain and `handlingClass==='forage'` bands only | source-verified |
| Forage storage bands are closed | `src/farmbench/engine/forage.ts#FORAGE_STORAGE:101` | Barn/windrow/etc.; no flower cooler band | source-verified |
| Failed-storage spoilage is grain-only | `src/farmbench/engine/infrastructure-assets.ts#failedStorageSpoilageFactor:699` | Applies only to failed `grain_bin`/`silo` | source-verified |
| Night path exists | `src/farmbench/engine/tick.ts#runTick:80` | Canonical systems then invariants | source-verified |
| Design intent requires nightly progression | `lat.md/crops.md:35`, `lat.md/weather.md:9` | Stored quality and weather documented; no flower curve | committed-artifact |

## Full trace

1. **Public tool/action + schema.** No decay read action with bunch support.
2. **Registration / availability.** Generic registry only.
3. **Handler.** No flower decay handler.
4. **Engine mutation.** `advanceStoredCropQuality:935` skips lots without a storability record; flower lots do not exist.
5. **Scheduler / Night caller.** Night tick has no flower storage system.
6. **Persisted state + invariants.** No decayed grade stamp.
7. **Observation / alert.** No spoilage alert.
8. **Ledger / NAV settlement.** No write-down from warm holding.
9. **Exact symbols / evidence class.** Source rows **source-verified**, doc rows **committed-artifact**.

## Findings

FCOOL-03 (Critical) and FCOOL-07 (High). Fix: add a flower holding band to `advanceStoredCropQuality:935` keyed on persisted temperature/RH and nights held, and extend `failedStorageSpoilageFactor:699` to the `flower_cooler` kind. See `findings-and-fixes.md`.
