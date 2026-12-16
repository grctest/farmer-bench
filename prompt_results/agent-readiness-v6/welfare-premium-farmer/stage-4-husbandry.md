# Stage 4 - Husbandry (breeding, calving, routine procedures, shearing)

Verdict: **Fully functional**. Evidence class: **source-verified**; runtime not re-probed.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | pass | `manage_livestock {breed, assist_birth, parturition, calving}`, routine procedures and `husbandry_task {task:'shear'}` are registered. |
| Reachable | pass | Requires a herd in the right reproductive/wool state; operator skill is state-derived. |
| Executed | pass | `src/farmbench/engine/routine-husbandry.ts#applyRoutineProcedure` applies defined procedures; `src/farmbench/engine/livestock-husbandry.ts#dystociaAtCalving` resolves at Night; `#shearingYield` and `#shearReliefActive` handle the annual clip. |
| Effective | pass | Dystocia at Night and immediate assistance use the same risk inputs (`src/farmbench/engine/livestock-ration.ts#dystociaRisk`); shearing relief is consumed once per clip.
| Observable / recoverable | pass | Complications are named with costs; assist_birth reduces the risk.
| Settled / durable | pass | Paid complications post once; the wool-clip guard prevents a second clip.
| Repeatable / economical | pass | Annual cycles supported.

## Trace

- Tools: livestock husbandry actions.
- Engine: `applyRoutineProcedure`, `dystociaAtCalving`, `dystociaRisk`, `shearingYield`, `shearReliefActive`.
- Night caller: calving path in the livestock tick.
- Persisted state: herd reproductive state, wool records.
- Observation/alert: herd status.
- Ledger/NAV: procedure cost, wool income.
- Exact symbols as above.

## Notes

No defect found. Immediate and Night paths share risk inputs, so the same event cannot be double-charged or double-credited.
