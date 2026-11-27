# Farm owner (W-owner) — findings and fixes

Severity per prompt rubric. All findings are source-verified; none were runtime-probed.

## OWN-02 — Medium — terminal owner outcome not observable

**Source:** `ownerWorkOutcome` yields `retired`/`deceased` (src/farmbench/engine/labor.ts:406-439) and `operatorQualifiedForOperation` fails closed on them (src/farmbench/engine/scheduler/index.ts:282-288), but `get_owner_status` (src/farmbench/tools/registry/observe.ts:1532) passes only wellbeing and ownerInjury into `ownerStatusPayload` (src/farmbench/engine/wellbeing-system.ts:433), which has no lifecycle input.
**Fix:** add `ownerLifecycle` to `ownerStatusPayload` input and to the handler, and publish status `retired`/`deceased` with a terminal flag.
**Positive regression:** a retired owner is reported terminal by get_owner_status and cannot be booked.
**Negative regression:** an ill (recoverable) owner is still reported as recovering with recovery days, not terminal.

## OWN-03 — Medium — off-farm income has no cited ledger posting

**Source:** `ownerOffFarmIncomeCents` (src/farmbench/engine/household-system.ts:39-49) gates income on owner availability; the Night household pass (src/farmbench/engine/labor-system.ts:610-635) stores it on `householdSeam` and reduces shortfall. No `postLedgerEntry` cash line for this income was found in the cited settlement path.
**Fix:** post a single ledger line in the Night household pass, or document it as non-cash and exclude it from NAV claims.
**Positive regression:** an available owner's off-farm income posts exactly once and raises cash/NAV.
**Negative regression:** an injured owner's income is zero, no line posted, and no double posting across nights.

## OWN-01 — Low — stale symbol in prompt

**Source:** no `OWNER_WORK_OUTCOME` symbol exists; the actual names are `OwnerWorkOutcome` (interface, labor.ts:406) and `ownerWorkOutcome` (function, :425).
**Fix:** correct the prompt/docs symbol name.
**Positive regression:** symbol lookup resolves to labor.ts:406/425.
**Negative regression:** no dangling reference remains.

## OWN-04 — Low — provisional owner_operator band

**Source:** `OWNER_OPERATOR_BANDS` (labor.ts:289-292) reads `owner_operator` from `catalog/data/labour/labour.json`, whose provenance is `estimate`/`low`.
**Fix:** calibrate or explicitly flag as provisional in agent-facing docs.
**Positive regression:** a 12 h owner day at 1.5x posts the catalog-derived premium.
**Negative regression:** a 13 h request is rejected rather than silently paid.

## Finding inventory

- OWN-02 (Medium)
- OWN-03 (Medium)
- OWN-01 (Low)
