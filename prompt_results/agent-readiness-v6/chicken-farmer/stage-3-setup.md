# Setup — chicken farmer

**Verdict: Partially functional — hatchery flow now batched (CHK-02 resolved); registration is hidden state (CHK-04).** Evidence: source-verified (runtime not re-probed).

## Evidence matrix

| Gate / claim | Current source | Status | Evidence |
|---|---|---|---|
| Exposed | `manage_poultry` actions `register`/`set_eggs`/`place`/`light`/`molt`/`status` | closed action schema (`poultry.ts:23`) | source-verified |
| Set eggs | `poultry.ts#setEggs:160-221` | up to `MAX_POULTRY_BATCHES=12`, `batchesPlanned`, cap rejection | source-verified (CHK-02 resolved) |
| Night | `advanceHatcheryNight:228`, `advanceLayerProgramNight:506` | owner-only callers `labor-system.ts:694-695` | source-verified |
| Registration | `registerPoultryCycle:112` creates `poultryCycle` | no `registered` status flag (CHK-04) | source-verified |
| Light/molt | `layerProductionFactor:475` | only for registered cycles | source-verified |

## Trace

One `set_eggs` call now schedules the full broiler flock in batches — the prior incubator-cap friction is resolved. Remaining gap: unregistered flocks silently lose light/molt multipliers with no status disclosure (CHK-04).

## How to fix

Expose `registered` derived from `poultryCycle` in herd/poultry status with an enabling tool to register.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Partially functional — CHK-04 remains open in current source. Current relevant symbols: `src/farmbench/engine/poultry.ts#poultryNextActions`, `src/farmbench/engine/poultry.ts#poultryFlockObservation`, `src/farmbench/engine/livestock-sale-gate.ts#procedureAdjustedSaleCents`. Historical stage analysis above is retained; no runtime probe was run.
