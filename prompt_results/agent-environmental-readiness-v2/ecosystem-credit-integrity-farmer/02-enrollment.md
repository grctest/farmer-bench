# Stage 2 — Enrollment

Question: can the agent enroll land, and does it mutate state?

## What works

- **source-verified** two ecosystem enrollment tools write the same seam:
  `enroll_ecosystem_market` (`src/farmbench/tools/registry/advanced-systems.ts:2043-2193`) on the
  catalog term, and `enroll_ecosystem_market_season` (`src/farmbench/tools/registry/programs.ts:1512-1711`)
  on the one-season contract via `ecosystemShortTermProgram` /
  `ECOSYSTEM_SHORT_TERM_CONTRACT_YEARS` (`src/farmbench/engine/ecosystem-markets.ts:71-111`).
- **source-verified** the registry fee is a real ledger post required before the record persists
  (`advanced-systems.ts:2134-2181`, `programs.ts:1651-1698`), and record ids come from a persisted
  high-water mark (`ecosystem-markets.ts#allocateEcosystemRecordId`, 50-69), not the caller.
- **source-verified** the season tool refuses CRP conflicts, practice-ineligible claims, duplicates and
  field-year stacking (`programs.ts:1544-1622`).
- **source-verified** `src/farmbench/engine/land-enterprises.ts#enrollLandEnterprise` (198-275) is a
  *different* enterprise (conservation easement / hunting lease) with a real cash payment; it is not
  the credit-enrollment authority.

## Gaps

- Previous gap still present (F3): the prompt's stage names `enrollLandEnterprise` as the credit
  enrollment authority, which would send an agent to the wrong program.
- New (N2): `enroll_ecosystem_market` has **no** duplicate or stacking guard. It checks only the CRP
  conflict (`advanced-systems.ts:2087-2105`) before allocating an id, unlike `programs.ts:1588-1622`.
  Two records can claim one field-year and both pay fees; verification later rejects them with
  `PROGRAM_CONFLICT`.
- New (N11): `loggedActions` is read at 2066-2070 and passed to
  `ecosystemFieldPracticeEligible` at 2071-2076, but that helper never reads it
  (`ecosystem-markets.ts:279-311`), and it is not echoed in `ignoredArgs` (2182-2189).
- New (N4): the advanced tool accepts `acres` above the field size (`acres_exceed_field` is filtered
  out at 2077-2086), which makes later verification impossible (`ecosystem-markets.ts:253`).
- New (N5): `cancel_ecosystem_enrollment` (`programs.ts:1712-1838`) cannot withdraw an enrolled record
  and returns `OK` anyway.
- New (N3): the claimed `cropId` is validated against the program once and then discarded; the record
  type has no crop field (`src/farmbench/engine/state/advanced-systems-state.ts:294-319`).

## Fix

- Correct the prompt to name `enroll_ecosystem_market`/`enroll_ecosystem_market_season`, and document
  land enterprises as a separate channel.
- Centralize duplicate/stacking/acres validation in `ecosystemEnrollmentRecord` so both tools share it.
- Surface required practice actions and eligible fields in `get_ecosystem_markets` before enrollment.
- Make cancellation honest: reject or actually cancel non-verified records.

## Verdict

Enrollment is a real, fee-posting state change, but the advanced tool is not practice-gated or
stacking-gated and can create unverifiable records. **Gapped.**
