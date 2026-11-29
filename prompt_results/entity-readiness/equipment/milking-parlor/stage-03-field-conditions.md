# Stage 03 — Best and worst conditions — Milking parlor

**Stage verdict: Fully functional (source-verified).**

## Evidence matrix
| Claim | Source symbol | Label |
|---|---|---|
| `wearPoints = min(5, h × wearFactor × 0.1 × weatherWearMultiplier)` per milking | `machinery.ts#applyMachineWear:232`; `registry-livestock.ts:1485-1491` | source-verified |
| Mud ×2.5 / frozen ×1.6 / forced ×1.5 | `machinery.ts#weatherWearMultiplier:152` | source-verified |
| Herd health/weather/parlor state observable before committing | `buildObservation` herd + `infrastructure.machines` | source-verified |

## Complete trace
- **Public tool/action:** milk collect with traffic override.
- **Registration/availability:** shared gates, weather/herd state disclosed.
- **Handler:** `milkingWeather` computed; `wearFactor` freezing ? 2 : 0.5 (`registry-livestock.ts:1486-1490`).
- **Engine mutation:** `applyMachineWear` writes condition/liner hours; hazard roll may set `outOfService`.
- **Scheduler/Night:** wear posted at collect; nightly exposure.
- **Persisted state/invariants:** `linerHours`/condition persist.
- **Observation/alert:** herd/weather/parlor state observable; forced milking is a chosen consequence.
- **Ledger/NAV:** wear→`repairs`/`cash`.
- **Evidence class:** source-verified.
