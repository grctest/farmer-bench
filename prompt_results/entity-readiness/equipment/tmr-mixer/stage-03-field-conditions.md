# Stage 03 — Best and worst yard conditions — TMR mixer wagon

**Stage verdict: Fully functional (source-verified).**

## Evidence matrix
| Claim | Source symbol | Label |
|---|---|---|
| `wearPoints = min(5, h × wearFactor × 0.1 × weatherWearMultiplier)` | `machinery.ts#applyMachineWear:232` | source-verified |
| Mud ×2.5 / frozen ×1.6 / forced ×1.5 on mixing order | `machinery.ts#weatherWearMultiplier:152`; `inputs.ts:985-989` | source-verified |
| `machineWorkRateFactor`/grounding at 40 slows/stops mixing | `machinery.ts#machineWorkRateFactor:286`, `#machineGrounded:578` | source-verified |

## Complete trace
- **Public tool/action:** `mix_tmr` / construct activation with traffic override.
- **Registration/availability:** shared gates, pad/trafficability observable.
- **Handler:** `mixTmr` computes `weather` and `wearFactor` (freezing ? 2 : 0.5) from state.
- **Engine mutation:** `applyMachineWear` writes condition/hours/mud hours.
- **Scheduler/Night:** wear posted at mix time; nightly exposure.
- **Persisted state/invariants:** condition/mud hours persist.
- **Observation/alert:** pad/weather state disclosed before committing; forced job is a chosen consequence.
- **Ledger/NAV:** wear→`repairs`/`cash`.
- **Evidence class:** source-verified.
