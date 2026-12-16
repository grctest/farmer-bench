# Stage 2 — Application

**Question:** call `createCertificationApplication`; is it exposed and does it
mutate real state?

## What the source shows

- `src/farmbench/engine/certifications.ts#createCertificationApplication`
  validates the catalog definition and acres, precomputes `certifiedAt` from
  `transition_years`, records `startedAt`, an optional `expiresAt`, and suspension
  bounds, and returns an application record.
- The tool `apply_certification` (`tools/registry/certification.ts#certificationToolEntries`)
  persists it under `extendedSystems.certifications`, charges the per-acre fee,
  and refuses a transition that cannot finish in the run unless the caller
  explicitly confirms.
- Records are added by `recordCertificationPractice` through the same tool group.

## Verdict

**Works.** Reachable, validated, cash-charging, persisted state.

## Evidence

Source-verified: `engine/certifications.ts#createCertificationApplication`,
`tools/registry/certification.ts#certificationToolEntries`.
