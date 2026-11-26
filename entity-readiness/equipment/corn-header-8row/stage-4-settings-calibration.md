# Stage 4 — Settings and calibration

This stage asks whether published combine windows are persisted and read, whether a too-fast speed or out-of-window concave/fan becomes measured bushels lost, whether a non-combine mount is rejected, and whether settings are observable and single-sourced. Evidence is `source-verified`; runtime **not re-probed**.

## Seven gates

| Gate | Status | Evidence |
|---|---|---|
| Exposed | Pass | `harvest_field` admits concave/fan/speed/rotor/sieve; `configure_machine` admits headerId. |
| Reachable | Pass | Both tools available in `M/A/E` without hidden state. |
| Executed | Partial | Loose tool bounds (0–30 mm, 400–1500 rpm, 2–12 kph) accept settings outside the published windows. |
| Effective | Partial | `combineLossFromSettings` debits integer bushels; `COMBINE_SETTING_WINDOWS` is a frozen constant and `machine.combineSettings` has no writer. |
| Observable + recoverable | Partial | Loss notice and lot report fields exist; status tool does not expose combine settings or the persisted window. |
| Settled + durable | Pass | Loss debited once on the lot (`combineLossApplied` stamp prevents the tick path double-charging). |
| Repeatable + economical | Not verifiable | No fixed-seed probe. |

## Evidence matrix

| Claim | Public tool / exact schema | Registration / availability | Handler | Engine mutation | Scheduler / Night caller | Persisted state + invariants | Observation / alert | Ledger / NAV | Source symbols (file:line) | Class |
|---|---|---|---|---|---|---|---|---|---|---|
| Published window | n/a (`COMBINE_SETTING_WINDOWS`) | not a tool | `combineRotorLossPct` reads constant | loss math only | — | no state field for window | not observable | — | `machinery.ts#COMBINE_SETTING_WINDOWS:1033`, `#combineRotorLossPct:1054-1080` | source-verified |
| Tool bounds vs window | `harvest_field` concave/fan/speed | field-work entry | bounds 0–30 / 400–1500 / 2–12 | `effectData` settings stamped | — | `order.effectData.*` | `COMBINE_SETUP_OUT_OF_BOUNDS` only outside loose bounds | — | `registry-work-order-harvest.ts:160-219`; `harvest.ts#combineSettingsInBounds:242-258` (no caller) | source-verified |
| Settings → bushels lost | same | same | `combineLossFromSettings(effectData, price)` | `quantity × (1 - rotorLossPct/100)`, value dock | `applyCombineLoss` tick pass (skipped when `combineLossApplied`) | lot `rotorLossPct`, `crackedGrainPct`, `combineLossApplied` | `COMBINE_SETTINGS_LOSS` notice | lot value haircut | `crop-completion.ts:995-999,1152-1196`; `machinery-system.ts:736-819` | source-verified |
| Persisted settings | `configure_machine` | machinery entry | no writer for `machine.combineSettings` | — | read-only in tick | `land-state.ts:59`, `invariants-foundation.ts:324-346` | — | — | `machinery-configure.ts:50-160`; `machinery-system.ts:753-776` | source-verified |
| Non-combine mount | `configure_machine headerId` | same | no mount predicate | header stamp allowed | — | `machine.headerId` | no specific code | — | `machinery.ts#checkMachineConfigure:463-524` | source-verified |

## Full trace

1. **Public tool / schema.** `harvest_field` accepts `cylinderConcaveMm`/`concaveClearanceMm`, `fanRpm`/`fanSpeedRpm`, `groundSpeedKph`, `rotorSpeedRpm`, `sieveOpeningMm` via alias reads (`registry-work-order-harvest.ts:160-178`); `configure_machine` accepts header/crop/attachment (`machinery-configure.ts:59-64`).
2. **Registration / availability.** One entry each (`registry.ts:380-441`); `M/A/E` phases; no gated placeholder.
3. **Dispatcher.** `validateToolArgs` enforces the closed schema; aliases normalized (`dispatcher.ts:1154-1180`, `registry-types.ts:206,276`); caller settings are preserved, not rewritten.
4. **Handler.** Tool bounds are checked at `:181-219`; `createOperationWorkOrder` stamps effectData at `:220-231`; `checkMachineConfigure` is called with power/capability only (`machinery-configure.ts:143-153`).
5. **Engine mutation.** `combineLossFromSettings` computes rotor loss/cracked grain (`harvest.ts:189-239`); `applyCombineLoss` is a second path gated by `combineLossApplied` (`machinery-system.ts:791-808`); `combineSettingsInBounds` has no caller.
6. **Scheduler / Night.** `applyCombineLoss` runs every tick but only on a completed harvest order whose machine has `calibrationDays`/`combineSettings` (`:736-757`).
7. **Persisted state + invariants.** `combineSettings` has a type and invariant but no writer; `effectData` settings are bounded by `invariants-foundation.ts:786-787`; `assertStateInvariants` validates.
8. **Observation / alert.** `COMBINE_SETTINGS_LOSS` notice (`:809-819`) and harvest report loss fields (`crop-completion.ts:1191-1196`); no settings readout in `get_machinery_status`.
9. **Ledger / NAV.** Loss is an inventory value/quantity haircut, not a direct cash post; NAV follows lot value.
10. **Evidence class.** Source-verified; no runtime probe.

## Finding links

F-04 (non-combine mount), F-06 (settings windows not persisted, no writer, dual paths, settings not observable). See `findings-and-fixes.md`.

**Stage verdict: Partially functional.**
