# `crp` program (Conservation Reserve) — entity audit

## Verdicts

| Dimension | Verdict |
|---|---|
| Overall | **Partially functional** |
| Technical support | **Partially functional** — parcel-scoped enrolment, eligible-parcel gating, stacking conflicts, 10–15 year contract disclosure, calibrated Night rental, breach fine/unenrollment and once-only marker are live. Gaps: the advertised annual payment is a stale flat rate, the published signup window is not enforced, and the prompt's "no CRP payment at Night" premise is obsolete. |
| Economic viability | **Not verifiable** — no authorized fixed-seed 365-day dispatcher probe; source-derived arithmetic only. |

## Frame / evidence labels

- Seed **7**, ruleset `standard`, opening scenario: default farm with a `program_eligible` parcel, horizon 365 days / 1460 ticks; second-season continuity from source. **No dispatcher probe, `bun test`, full check chain or live provider was run.**
- **source-verified** current `src/farmbench`; **committed-artifact** design docs; **runtime-probed** none; **historical** prior audits not used for status.

## Critical correction to the prompt premise

The prompt asks to confirm "the absence of a CRP payment at Night". Current source **does** pay CRP at Night: `engine/finance/transfers-night.ts#crpRentalNight:282` is called by `engine/finance-system.ts:137`. It uses the calibrated band (`CALIBRATED_PROGRAMS.crp`: 24,500–29,000¢/acre, 5,000,000¢ annual cap, payment month 10) and a `crp_paid:<year>` once-only marker. `postFsaArcPlc` still filters only `arc_plc:`/`ARC:`/`PLC:` elections, so **that** boundary claim is correct; it is not the CRP settlement authority.

## Verified loop

- `enroll_crp` (`tools/registry/leases.ts:1614`) checks catalog `program_eligible`, owned-or-leased-with-active-lease, duplicate `crp:<parcel>`, and stacking conflicts; writes the application and a conservation restriction on leased parcels.
- `apply_grant programId=crp` returns `UNSUPPORTED` with `enrollingTool:'enroll_crp'` and discloses eligible parcels (`tools/registry/programs.ts:266–289`).
- `get_programs` publishes contract years 10–15, payment month/day, annual cap and deadline (`tools/registry/observe.ts:1288–1320`).
- `crpRentalNight` pays on `crpPaymentDay()` or legacy day 200, withholds on planted-cover breach (`CRP_BREACH` notice + 25,000¢ fine or lease clawback), unenrolls breached parcels, and marks `crp_paid:<year>` once.
- `crpEnrollmentEffects` is called (advisory readout) in `enroll_crp` data at `leases.ts:1719`; `allocateExtendedPrograms` has no production caller.

## Top findings

| ID | Sev | Summary |
|---|---|---|
| CR-01 | High | Advertised `annualPaymentCents` (15,000¢/acre) disagrees with Night's calibrated band (≈26,750¢/acre) |
| CR-02 | Medium | Published Sep 16–Dec 11 signup window and day-30/137 gates are not enforced by `enroll_crp` |
| CR-03 | Low | Prompt's "no production caller / no Night payment" premises are stale |

## Stage documents

Existing per-stage matrices/traces are in `stage-01-identity-terms.md` … `stage-08-profit-invariants-repeatability.md`. **Current-source corrections in `findings-and-fixes.md` override stale stage claims** (notably stage-04's "no production caller / postFsaArcPlc is the only payment" narrative). Supporting: [findings-and-fixes.md](findings-and-fixes.md), [verification.md](verification.md).
