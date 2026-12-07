# Stage 5 — Ignored caller clear-flags

Tactic: pass `quarantineCleared`, `withdrawalCleared`, `certificateOnFile` to clear a gate.

## Evidence matrix

| Field | Value |
|---|---|
| Flag set | `IGNORED_MOVEMENT_CLEAR_FLAGS` = `certificateId`, `certificateOnFile`, `clearStandstill`, `standstillCleared`, `quarantineCleared`, `withdrawalCleared`, `withdrawalComplete` (`livestock-movements.ts:83-91`) |
| Echo | `ignoredMovementArgs` returns those set truthy (`94-103`), surfaced in `MovementPermitResult.ignoredArgs` |
| Lot/outlet overrides | `LOT_OUTLET_OVERRIDE_KEYS` includes `quarantine`, `quarantineOverride`, `grade`, `price`, ... echoed by `ignoredLotOutletArgs` (`food-safety.ts:598-617`) |
| Dispatcher | `assertSourceDerivedArgs` appends un-echoed rejected price keys (`dispatcher.ts:161-186`) |
| Source symbol | `livestock-movements.ts#IGNORED_MOVEMENT_CLEAR_FLAGS`, `food-safety.ts#ignoredLotOutletArgs` |
| Evidence class | source-verified |

## Per-gate trace

- Caller clear-flags are never read as authority; the gate reads persisted
  `disease`, `treatments`, `movements` and certificate ids.
- Flags are echoed, so the attempt is disclosed rather than silently applied.

## Conclusion

Caller clear-flags are inert and echoed. Fully functional; no finding.
