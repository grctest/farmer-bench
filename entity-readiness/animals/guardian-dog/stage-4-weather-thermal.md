# Stage 4 — Weather and thermal (good and bad)

Thermal stress is applied by a species-agnostic daily tick path that reads `herd.shelterKind`, so a yard-housed dog is affected by heat/cold; there is no dog-specific yard/shelter intervention wired from the buy path, and `heatIntakeFactor` is used in a separate husbandry path rather than the dog's predation effect.

## Evidence matrix

| Gate | Result | Evidence class |
|---|---|---|
| Exposed | No dog thermal tool; shelter is set through generic housing/shelter state. | [S] |
| Reachable | `herd.shelterKind` is optional; absent ⇒ no relief (open ground). | [S] |
| Executed | `thermalReserveForHerd` runs in the daily tick for every herd, including dogs. | [S] |
| Effective | Health/mortality bands and shelter relief persist into `healthPct`; thermal load does not touch dog predation contribution. | [S] |
| Observable + recoverable | `THERMAL_SHELTERED` / cold-stress notices with enabling tool `get_herd_status`. | [S] |
| Settled + durable | Health persists; no separate cash settlement for thermal stress. | [S] |
| Repeatable + economical | Repeatable daily; no dog-specific thermal economics. | [S] |

## Full trace

- **Public tool / action + exact schema.** Generic `manage_livestock` / housing tools; no `guardian_dog` thermal action exists or is required.
- **Registration / availability predicate.** Tick systems are static; thermal path runs regardless of species.
- **Handler.** `thermalReserveForHerd` (`livestock-tick.ts:163-229`) calls `thermalBandsForDay` (`:178`), adds wind-chill cold danger (`:186-202`), then `mitigateThermalLoad` (`:203-210`) reading `herd.shelterKind`.
- **Engine mutation.** Thermal penalty feeds `dHealth`/`stressLoad` and `thermalMortality` into `updateLivestock` (`livestock-tick.ts:1075-1085`); health clamped in `care.ts` / tick.
- **Scheduler / Night caller.** Daily/Night tick via `runTick`; notices emitted when `night && relief.relieved` (`:211-223`).
- **Persisted state + invariants.** `herd.shelterKind`, `healthPct` (0–100 validated at `invariants-livestock.ts:274-276`). No persisted dog `guardianWalk` ↔ thermal link.
- **Observation / alert.** `THERMAL_SHELTERED`, `NOTICE-COLD-STRESS` at `livestock-tick.ts:211-229`; enabling-tool mapping at `observe-alerts.ts:1526`.
- **Ledger / NAV settlement.** Health affects `livestockNavValueCents` survival rescale; no direct cash.
- **Exact source symbols.** `livestock-ration.ts:727` (`heatIntakeFactor`), `:747` (`mitigateThermalLoad`), `:791` (`thermalBandsForDay`), `:834` (`shelterThermalRelief`); `livestock-tick.ts:163-229,1075-1085`; `livestock-husbandry.ts:411` (the only live `heatIntakeFactor` caller); `observe-alerts.ts:1526`.
- **Evidence class.** [S]. Runtime not re-probed.

## Findings

GD-07 (shelter/yard not modeled for dogs from the buy path). Thermal bands themselves are live and safe. See `findings-and-fixes.md`.
