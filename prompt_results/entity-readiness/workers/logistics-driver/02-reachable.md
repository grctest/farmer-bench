# 02 — Reachable

Gate: `availableToolsForState`, active-domain/opening-state prerequisites, phase
locks, capacity, inventory, cash, certifications and enabling tools let a correct
agent arrive without hidden state or caller-forged values.

## Reachability chain (agent-authored state)

1. `hire_worker role=logistics` — `available: externalLaborAllowed`; requires
   cash ≥ hiring cost and a catalog wage band; rejects `WAGE_OUT_OF_BAND`,
   `HEADCOUNT_EXCEEDED`, `DUPLICATE_WORKER`, `CATALOG_REQUIRED`.
2. `manage_workforce action=specialty specialty=machine_operator` — requires
   skill ≥ 0.6 (`setWorkerSpecialty`); otherwise `SKILL_TOO_LOW`.
3. `manage_workforce action=certification certification=cdl` (only meaningful if
   LOG-02 is fixed) — `attemptCertification`, 6,000 c, seeded pass, cooldown.
4. `buy_ppe` — `PPE_REQUIRED` gate on any machine-operator binding.
5. Own a haul-capable truck — `haulLoadGate` returns `NO_CAPABLE_EQUIPMENT`
   without one; capacity also needs a serviceable truck
   (`capacityResourcesForState` → `serviceableTrucks`).
6. `schedule_delivery` — same-day delivery booking; `haul_load` returns
   `SLOT_REQUIRED` without it.
7. `haul_load` — `INSUFFICIENT_INVENTORY`, `PRECONDITION_FAILED`,
   `INSUFFICIENT_FUNDS`, then activation.
8. `activate_work_order` / `delegate_work_order` — binds the driver via
   `operatorQualifiedForOperation`.
9. `settle_elevator` — requires `storageStructureId === 'elevator'` (only after
   the haul) and passes the sale gates.

## Evidence matrix

| Check | Source | Evidence | Result |
|---|---|---|---|
| Tool availability predicates | `registry/labor.ts` (`externalLaborAllowed`), `registry/delegation.ts` (needs an employed worker) | source-verified | Pass |
| Wage band gate | `labour.json` (logistics 1700–3000), `ROLE_WAGE_BAND`, `hire_worker` | source-verified | Pass |
| Specialty floor | `WORKER_SPECIALTIES.machine_operator.minSkill = 0.6` | source-verified | Pass (but shadows 0.5, LOG-05) |
| PPE prerequisite | `registry-work-order-activation.ts` `PPE_REQUIRED` | source-verified | Pass |
| Truck prerequisite | `haulLoadGate` / `machinery.ts` capability | source-verified | Pass |
| Booking prerequisite | `bookedDeliveryBu` + `SLOT_REQUIRED` | source-verified | Pass |
| Cash prerequisite | `INSUFFICIENT_FUNDS` with `borrow_operating_line` | source-verified | Pass |
| No caller economic forgery | caller `priceCentsPerBu`/`basisCentsPerBu` ignored; `cdlExemptMiles` ignored | source-verified | Pass |
| CDL reachable in agent state | all destinations ≤ 42 km | source-verified | **Fail — LOG-02** |

## Notes

- `capacityResourcesForState` derives `crew`, `bindableCrew`, `trucks` (serviceable
  truck count) and `effectiveCrewHoursFactor` from persisted state; no phantom
  crew or truck floor.
- Route to a legal haul exists today for skill ≥ 0.6 drivers with the specialty,
  PPE stock, a truck and a same-day booking.

**Gate result: Reachable (with CDL gate unreachable in agent-authored state, LOG-02).**
