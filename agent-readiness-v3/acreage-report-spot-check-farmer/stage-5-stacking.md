# Stage 5 — Stacking

## Intended behavior

Stacked enrollments must respect exclusivity: ARC and PLC are mutually exclusive for a crop, and cost-share should conflict with CRP. `lat.md/information-programs.md#Programs` names `programStackingConflict`, `programApproved`, and the `PROGRAM_CONFLICT` rejection code; `lat.md/error-model.md#Tool result codes` classifies it.

## What works now (seed 1)

- The engine conflict predicate is now genuinely useful: `programStackingConflict` normalises `arc_plc:<KIND>:<crop>` ids through `arcPlcElection`/`normalizeProgramId` and returns true for ARC vs PLC on the same crop, and for `eqip`/`crp` (`src/farmbench/engine/programs.ts#programStackingConflict:70-88`, `#normalizeProgramId:46`, `#arcPlcElection:58`). `programStackingAllowed` checks all pairs (`programs.ts:91-98`).
- `apply_grant` calls the gate on every branch: disaster (`src/farmbench/tools/registry/programs.ts:212-223`), unknown/generic programs (345-355), cost-share (381-392), and ARC/PLC (586-599). Non-program bookkeeping is partly excluded by `NON_PROGRAM_PREFIXES` / `stackableApplications` (`programs.ts:126-142`).
- Probe: electing PLC corn then ARC corn returned `PROGRAM_CONFLICT` with the full applications list, closing v2 finding CE-3 for the same-crop case.
- Probe: cost-share now runs through `evaluateExtendedProgram`, so `PRACTICE_BEFORE_APPROVAL` (EQIP, `requiresApprovalBeforePractice: true`) and `PROGRAM_CONFLICT` (conflictsWith `crp`) are reachable in source (`programs.ts:88-117`, `engine/programs.ts:389-405`). The v2 finding that these codes were unreachable for cost-share is FIXED.
- Recoverable result codes now map to agent-visible `rejected` rather than generic `error`: `toolStatusForCode` treats all known non-harness codes as rejections (`src/farmbench/tools/registry-types.ts#toolStatusForCode:285-300`), fixing v2 CE-7.

## What is broken or missing now

1. **AR-02 (HIGH): two crop elections create false self-conflicts.** `apply_grant` writes `fsa_election_day:<year>:<crop>:<day>` and `fsa_acreage_day:<year>:<crop>:<day>` into `programsState.applications` (`src/farmbench/tools/registry/programs.ts:608-635`), but `NON_PROGRAM_PREFIXES` lists only `acreage_report:`, `filed:`, `applied:`, `compliance_penalized:`, `certification_audited:` and `fsa_paid:` (`programs.ts:126-134`). `normalizeProgramId` reduces two different `fsa_election_day:` keys to the same base `fsa_election_day`, so `programStackingConflict` returns true (`left === right` at engine line 85). Probe: after PLC corn + ARC soybean elections, `apply_grant eqip acres 10 approved true` returned `PROGRAM_CONFLICT` with `conflictsWith` listing both elections' bookkeeping keys. A filer with a normal multi-crop FSA file cannot then enroll cost-share.
2. **AR-07 (MEDIUM): CRP enrollment bypasses the gate.** `enroll_crp` appends `crp:<parcelId>` directly to applications without calling `programStackingAllowed` or `programStackingConflict` (`src/farmbench/tools/registry/leases.ts#enroll_crp:840-897`). The EQIP↔CRP conflict is enforced only when EQIP is applied after CRP (cost-share branch); enrolling CRP after EQIP is unchecked. Probe: `enroll_crp` with the seed-1 leased parcel and no `leaseId` returned `VALIDATION_ERROR`, so the bypass is source-verified rather than cash-verified in this seed.
3. **`programApproved` is unused on the live path.** Its only callers are public re-exports (`src/farmbench/public/engine.ts:528`), so program funding/eligibility/stacking is not combined through this documented predicate.
4. **Conflict results leak bookkeeping keys to the agent.** `PROGRAM_CONFLICT` data returns the raw `applications` array (`programs.ts:221,353,390,597`), including `fsa_election_day:...` rows that are not programs. This makes the false-conflict diagnosis harder for an agent.

## Exact fixes

- Add `fsa_election_day:` and `fsa_acreage_day:` to `NON_PROGRAM_PREFIXES` in `src/farmbench/tools/registry/programs.ts`, or stop encoding dates in application strings and store them in a typed `programsState` field. Verify with a two-election probe that EQIP then returns `OK`.
- Call `programStackingAllowed([...stackableApplications(applications), 'crp:' + parcelId])` inside `enroll_crp` (`src/farmbench/tools/registry/leases.ts`) and return `PROGRAM_CONFLICT` with parsed programme ids, not raw keys.
- Return normalised, deduplicated conflict ids in `PROGRAM_CONFLICT.data.conflictsWith` (use `normalizeProgramId`), and use `programApproved` in `apply_grant` so funding and stacking gates share one predicate.
