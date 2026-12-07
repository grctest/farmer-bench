# Stage 6 — Frugal holding (shelf life without a cooler)

Setup: seed 42 · current ruleset · standard diversified farm · 365 days · runtime **not re-probed**.

## Evidence matrix
| Gate | Result | Evidence | Source symbol |
|---|---|---|---|
| Exposed | Pass | `get_storage_status`, `manage_storage action=hold_flowers` | `src/farmbench/tools/registry/storage.ts:1853-1854` |
| Reachable | Fail (lean path) | `hold_flowers` refuses without a serviceable cooler | `src/farmbench/engine/infrastructure-assets.ts#flowerCoolingGate` |
| Executed | n/a | no lean action exists | `src/farmbench/tools/registry/storage.ts#holdFlowers` |
| Effective | Partial | no-cooler decay is modeled at Night, but not selectable | `src/farmbench/engine/flower-quality.ts#advanceFlowerQuality:160-176` |
| Observable/recoverable | Pass | `COOLING_REQUIRED` with `build_structure`/`repair_structure` | `src/farmbench/engine/infrastructure-assets.ts#flowerCoolingGate` |
| Settled/durable | Pass | spoilage applied once via `lastFlowerDecayOrdinal` | `src/farmbench/engine/crop-quality.ts:1243-1248` |
| Repeatable/economical | Not verifiable | cooler 400,000c vs provisional price | `src/farmbench/engine/infrastructure-assets.ts:344` |

## Trace
- **Tool/schema:** `hold_flowers` (lotId only; caller temp/RH ignored).
- **Registration/availability:** available, but behind `flowerCoolingGate`.
- **Handler:** `holdFlowers`.
- **Engine mutation:** no mutation on refusal; otherwise cooler setpoints.
- **Scheduler/Night caller:** Night decay uses `NO_COOLER_TEMPERATURE_C`/`NO_COOLER_RH_PCT` only for unheld lots.
- **Persisted state/invariants:** `flowerQuality`, `storageLossPct`.
- **Observation/alert:** cooling-required notice.
- **Ledger/NAV:** cooler capital/energy if built.
- **Source symbol:** `src/farmbench/engine/infrastructure-assets.ts#flowerCoolingGate`.

## Stage verdict
**Not functional (lean path).** There is no no-cooler holding action. Decay without a cooler exists in `advanceFlowerQuality` but is not selectable through the tool surface because `hold_flowers` requires the cooler. Finding MI-01.
