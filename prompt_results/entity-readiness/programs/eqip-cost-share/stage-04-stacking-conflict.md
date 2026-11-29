# Stage 4 — Stacking conflict (`eqip`)

**Bottom line: PASS (source-verified).**

| Gate | Verdict | Evidence |
|---|---|---|
| Exposed | PASS | `programStackingConflict` (`engine/programs.ts:74-101`) declares `eqip:crp` and `crp:eqip` (`:91-92`); `programStackingAllowed` (`:104-111`) wraps it. |
| Reachable | PASS | `apply_grant` checks stacking before the cost-share branch (`tools/registry/programs.ts:468-479`) and `evaluateExtendedProgram` re-checks `definition.conflictsWith` plus `programStackingConflict` (`engine/programs.ts:403-412`). |
| Executed | PASS | A stored CRP key `crp:<parcelId>` normalizes to `crp` (`engine/programs.ts:50-59`), so `programStackingConflict('eqip','crp:<parcel>')` is true. `enroll_crp` likewise checks `programStackingConflict(entry, 'crp:<parcel>')` (`leases.ts:1694-1706`). |
| Effective | PASS | The conflicting application returns `PROGRAM_CONFLICT` with no ledger or `programsState` mutation (`programs.ts:474-479`; `leases.ts:1701-1706`). |
| Observable | PASS | Conflict data includes `conflictsWith` list. |
| Settled | N/A | — |
| Repeatable | NOT PROBED | — |

**Verified-correct boundary.** `definition.conflictsWith.includes(activeId)` uses the raw stored key and would not match `crp:<parcel>`, but the OR'd `programStackingConflict(definition.id, activeId)` covers it (`engine/programs.ts:403-409`), so the gate is effective. Runtime **not re-probed**.
