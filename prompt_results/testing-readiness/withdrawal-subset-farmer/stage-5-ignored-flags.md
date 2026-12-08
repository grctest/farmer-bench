# Stage 5 — Ignored caller clear-flags

Tactic: pass `quarantineCleared`, `withdrawalCleared`, `certificateOnFile` to clear a gate.

## Evidence matrix

| Field | Value |
|---|---|
| Flag set | `IGNORED_MOVEMENT_CLEAR_FLAGS` = `certificateId`, `certificateOnFile`, `clearStandstill`, `standstillCleared`, `quarantineCleared`, `withdrawalCleared`, `withdrawalComplete` (`livestock-movements.ts:83-91`) |
| Echo | `ignoredMovementArgs` returns those set truthy (`94-103`), surfaced in `MovementPermitResult.ignoredArgs` - but the tool caller `movementFollowup` forwards none of these flags into the permit input (`registry-livestock-followups.ts:170-187`), so at the tool boundary only `certificateId` is echoed (NEW-01) |
| Lot/outlet overrides | `LOT_OUTLET_OVERRIDE_KEYS` includes `quarantine`, `quarantineOverride`, `grade`, `price`, ... echoed by `ignoredLotOutletArgs` (`food-safety.ts:598-617`) |
| Dispatcher | `assertSourceDerivedArgs` appends un-echoed rejected price keys (`runner/dispatcher.ts:162-186`) |
| Source symbol | `livestock-movements.ts#IGNORED_MOVEMENT_CLEAR_FLAGS`, `food-safety.ts#ignoredLotOutletArgs` |
| Evidence class | source-verified |

## Per-gate trace

- Caller clear-flags are never read as authority; the gate reads persisted
  `disease`, `treatments`, `movements` and certificate ids.
- Flags are inert, but most are not echoed at the tool boundary: only
  `certificateId` is disclosed (NEW-01), so `quarantineCleared`-style keys are
  silently dropped rather than reported.

## Conclusion

Caller clear-flags are inert but only partially echoed. Partially functional;
see NEW-01.
