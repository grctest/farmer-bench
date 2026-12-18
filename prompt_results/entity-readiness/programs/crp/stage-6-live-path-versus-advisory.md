# Stage 6 — Live path versus advisory (`crp`)

**Verdict: Pass.** The current source cleanly separates the live CRP path (`enroll_crp` → `crpRentalNight`) from advisory helpers (`allocateExtendedPrograms`, the state-effect fields of `crpEnrollmentEffects`, and the dead provisional rate constant), and the design docs describe that split accurately.

Evidence frame: seed `1`, `standard`, default opening, 365-day horizon (recorded, not executed). All current claims are **source-verified**; no runtime probe.

## Evidence matrix

| Claim | Source symbol / location | Evidence class | Result |
|---|---|---|---|
| `crpEnrollmentEffects` has a live production caller | `tools/registry/leases.ts:2249-2254`; `engine/programs.ts#crpEnrollmentEffects:755-785` | source-verified | Pass |
| `allocateExtendedPrograms` does not route through CRP enrollment | `engine/programs.ts#allocateExtendedPrograms:673-705` (no call); exports `public/engine.ts:279` | source-verified | Pass |
| CRP cash settled by Night, not by advisory helper | `finance-system.ts:177`; `transfers-night.ts#crpRentalNight:349-473` | source-verified | Pass |
| Advisory effects are disclosed in tool data, not applied to state | `leases.ts:2249-2254` (data only); no state field written from `plantableAcres`/`rentObligationAcres` | source-verified | Pass (documented advisory) |
| `apply_grant` CRP is a non-settling redirect | `tools/registry/programs.ts#apply_grant:520-543` (`UNSUPPORTED`, `enrollingTool`) | source-verified | Pass |
| Doc boundary claim is accurate, not stale | `lat.md/information-programs.md:37` | source-verified | Pass |
| Dead provisional rate constant | `leases.ts#CRP_PAYMENT_CENTS_PER_ACRE:85-86` (zero callers, contradicts live 26,750c rate) | source-verified | **Low drift (CRP-07)** |

## Complete trace

- **Exposed** — advisory helpers are public engine symbols (`public/engine.ts:279,430`, `public/engine-finance.ts:196,198`); the live path is the `enroll_crp`/`unenroll_crp` tool pair and the internal Night subsystem. `source-verified`.
- **Reachable** — only the tool pair is provider-reachable; `allocateExtendedPrograms` and `crpEnrollmentEffects` are not registered as tools. `source-verified`.
- **Executed** — `enroll_crp` calls `crpEnrollmentEffects` for disclosure (`leases.ts:2249`); no handler calls `allocateExtendedPrograms` for CRP. `source-verified`.
- **Effective** — only the `crp:` application marker, lease restriction and Night ledger posting change scored state; advisory effect fields do not. `source-verified`.
- **Observable and recoverable** — advisory values appear in `enroll_crp.data.enrollmentEffects`; the redirect from `apply_grant` names `enroll_crp`; recoverability is `unenroll_crp`. `source-verified`.
- **Settled and durable** — settlement is solely Night's (`crpRentalNight`); no advisory helper posts cash. `source-verified`.
- **Repeatable and economical** — no advisory helper mints cash; economics open at stage 8. `source-verified`.

## Findings at this stage

- No live-path/advisory defect. **CRP-07 (Low)** records the dead provisional constant and the orphan eligibility helper as drift risks.

## Resolved since prior audit

- Prior F-05 ("doc claims `allocateExtendedPrograms` routes through `crpEnrollmentEffects`") is **not re-opened**: the current source has no such routing, and the current doc (`lat.md/information-programs.md:37`) calls both advisory helpers while naming the live `enroll_crp`/`crpRentalNight` path — `source-verified`.
- Prompt note "`apply_grant` CRP `UNSUPPORTED` routing with `enrollingTool` is intentional" — **confirmed current** at `tools/registry/programs.ts:520-543`; do not re-report.
