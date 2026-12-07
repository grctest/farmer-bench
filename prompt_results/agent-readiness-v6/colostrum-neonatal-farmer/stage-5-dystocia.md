# Stage 5 — Dystocia

Trace `manage_livestock action=assist_birth`, calving/parturition aliases, method
costs, operator skill, seeded losses and dam/calf outcomes.

## Evidence matrix

| Gate | Result | Evidence |
| --- | --- | --- |
| Exposed | Pass | `assist_birth` action on `manage_livestock`; husbandry registry |
| Reachable | Pass (source) | Herd in calving window |
| Executed | Pass (source) | `dystociaAtCalving` (`livestock-husbandry.ts:635`) via `manageLivestockHusbandry` |
| Effective | Pass (source) | Risk from `dystociaRisk` (`livestock-ration.ts:609`) affects losses |
| Observable/recoverable | Pass (source) | Dam-side risk published (`foundation.ts:359`) |
| Settled/durable | Pass (source) | Live births/deaths recorded once |
| Repeatable/economical | Not re-probed | Method cost vs loss not measured |

## Trace

- **Tool/schema.** `manage_livestock action=assist_birth` with dam herd id and
  method.
- **Handler.** `manageLivestockHusbandry` (`registry-livestock-husbandry.ts`)
  calls `dystociaAtCalving`.
- **Engine mutation.** Method cost, seeded losses, dam/calf outcomes; births go
  through `recordHerdBirth` (`livestock-nutrition.ts:407`).
- **Scheduler/Night caller.** `advanceGestation` (`livestock-breeding.ts:69`) /
  `advanceHerdGestation` (241) drive due dates.
- **Persisted state/invariants.** Gestation and newborn records.
- **Observation/alert.** `damSideDystociaRisk` in `get_herd_status`.
- **Ledger/NAV.** Assist cost posted; dead calf removes value.
- **Source symbols.** `dystociaAtCalving`, `dystociaRisk`, `advanceGestation`,
  `advanceHerdGestation`, `manageLivestockHusbandry`.
- **Evidence class.** source-verified.

## Notes

CN-E is resolved: dam-side dystocia risk is published. Assisted and automatic
calving share `dystociaRisk`, and birth recording is centralized in
`recordHerdBirth`, which makes double-counting unlikely. Stage verdict:
**implemented, runtime not re-probed.**
