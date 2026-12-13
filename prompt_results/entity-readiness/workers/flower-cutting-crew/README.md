# Flower cutting crew readiness

Entity: the `flower_cutting_crew` - the hired/owner working capacity that cuts `cut_flowers` and `sunflower_flowers`.

Fixed evidence setup (recorded, never executed in this audit): seed `42`, ruleset `realism_v1`, canonical standard opening, horizon 365 days. Runtime behaviour is **not re-probed**: no dispatcher probe or model call was authorized in this unattended batch.

## Overall verdict

**Partially functional** (technical support), with three High findings.

- **Technical support: Partially functional.** The `flower_cutter` specialty now exists (`WORKER_SPECIALTIES`), per-cut hour booking exists (`postFlowerCutLabour`, `flowerCutHoursForAcres`), flower PPE exists (`cut_gloves`), and wages/fatigue flow through the worker record. But the live flower harvest is booked as operation `harvest`, which maps to `machine_operator`, so the cutter specialty never qualifies it (FCC-01); the per-cut posting checks neither specialty, skill nor availability (FCC-02); and the harvest completion falls back to a cash charge and completes even with no crew or PPE (FCC-03).
- **Economic result: Not verifiable from source alone.** No run was executed; the source proves the gates and the double-charge structure, not realized profit.

## Files

- [stage-1-identity-hiring.md](./stage-1-identity-hiring.md)
- [stage-2-qualification.md](./stage-2-qualification.md)
- [stage-3-availability-reliability.md](./stage-3-availability-reliability.md)
- [stage-4-per-cut-hours-binding.md](./stage-4-per-cut-hours-binding.md)
- [stage-5-fatigue-recovery-overtime.md](./stage-5-fatigue-recovery-overtime.md)
- [stage-6-ppe-heat-safety.md](./stage-6-ppe-heat-safety.md)
- [stage-7-wage-posting.md](./stage-7-wage-posting.md)
- [stage-8-task-delegation-observation.md](./stage-8-task-delegation-observation.md)
- [stage-9-crop-implement-completion.md](./stage-9-crop-implement-completion.md)
- [stage-10-failure-modes.md](./stage-10-failure-modes.md)
- [stage-11-profit-invariants-repeatability.md](./stage-11-profit-invariants-repeatability.md)
- [findings-and-fixes.md](./findings-and-fixes.md)
- [verification.md](./verification.md)

## Finding summary

Critical 1 (FCC-03) / High 2 (FCC-01, FCC-02) / Medium 4 (FCC-04, NEW-01, FCC-07, FCC-08) / Low 3 (FCC-05, FCC-06, FCC-09).

Note: the prompt's implementation notes say no flower-cutting specialty exists; current source **does** define `flower_cutter` (`src/farmbench/engine/workforce.ts:44`), so that premise is corrected here. The remaining absence is the operation mapping, not the specialty.
