# Milker specialty audit

Entity: `milker` production specialty (label "Milking and parlor care", `minSkill 0.5`). It is a
specialty assigned through `manage_workforce`, not a role string, and has no separate wage band.
Output of a source-first audit of `/workspace/farmer-bench`; nothing outside
`prompt_results/` was modified.

## Overall verdict

**Partially functional** -> **Partially functional** (enhancement pass: verdict retained).

- **Enhancement pass:** 3 original findings re-checked against current source: 2 confirmed, 1
  corrected (MK-01 scope), 0 invalidated, 0 new. See
  [findings-and-fixes.md](findings-and-fixes.md#enhancement-pass-summary).
- **Technical result:** The specialty is defined with the published floor, assigned only above
  0.5, and gates real parlour work through `SPECIALTY_FOR_OPERATION.milking` and the
  `manage_livestock collect` path. Milking cadence (2/3x), 2.5 h per 40 cows, parlor stall/session
  capacity, SCC/mastitis, bulk-tank temperature, antibiotic withdrawal and alternate-outlet gates
  are all real, and milk is priced from persisted truth with the worker's skill factor. The defects
  are on the chore path (`assign_task kind=milking` does not enforce the milker specialty and
  performs no milking; the same gate bypass affects other mapped specialties) and in the default
  operator selection, which refuses owner milking when a non-milker crew exists.
- **Economic result:** **Not verifiable** here. Milk revenue and quality deduction paths are
  source-verified, but no season was run.

## Evidence setup

Seed `42`, current ruleset, `standard diversified farm`, 365 days. Runtime **not re-probed**.

## Files

- [stage-1-identity-and-qualification.md](stage-1-identity-and-qualification.md) - stages 1-3.
- [stage-2-scheduling-and-authority.md](stage-2-scheduling-and-authority.md) - stages 4-6.
- [stage-3-safety-and-performance.md](stage-3-safety-and-performance.md) - stages 7-8.
- [stage-4-effectiveness-and-economics.md](stage-4-effectiveness-and-economics.md) - stages 9-12.
- [findings-and-fixes.md](findings-and-fixes.md).
- [verification.md](verification.md).
