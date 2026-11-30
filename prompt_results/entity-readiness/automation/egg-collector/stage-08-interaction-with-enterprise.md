# Stage 8 — Interaction with the enterprise it serves (`egg_collector`)

**Gate: fully functional (source-verified).**

## Evidence matrix

| Claim | Exact source symbol | Evidence class |
| --- | --- | --- |
| Layer housing/labour scope | `automation-profiles.ts` (136–147), `automation-effects.ts#autoEggCollection` (142–147) | source-verified |
| Control Night no-op | `automation.ts#runNightAutomations` (384–391, 627–641) | source-verified |
| Named downstream reads | `automation-effects.ts#autoFeed` (106–118), `#autoMilking` (229–237) | source-verified |

## Complete trace

Control case (no asset/power/rule) leaves state unchanged. Named downstream comparisons — feeder `inventory −kg` → `feedReserveKg +kg`, milker `missedMilkings:0`/`lastMilkDay` — confirm the real-persisted-delta pattern; the collector writes an `eggs` inventory lot and a balanced ledger entry. A failed/unpowered collector emits a specific reason with an enabling tool, so the flock is not silently declared served. Evidence: source-verified; runtime not probed.

No independent finding for this stage.

## Renewal (current source, 2026-11-30)

**Stage 8 — Interaction with the enterprise it serves (`egg_collector`)** is **fully functional** against current source. Live symbols for this path include `automation-effects.ts#EGG_CENTS_PER_DOZEN/#autoEggCollection`, `species-husbandry.ts#SPECIES_CHORES.collect_eggs`, `runNightAutomations`, `sellAutomationAsset`, `get_power_status`, `postLedgerEntry`, `assertStateInvariants`. No finding remains open for this stage. Evidence is **source-verified** by direct reads; no runtime provider, dispatcher probe or full test suite was run, so no `runtime-probed` claim is made.
