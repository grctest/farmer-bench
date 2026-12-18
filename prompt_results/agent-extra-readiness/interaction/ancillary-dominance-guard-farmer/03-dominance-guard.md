# Stage 3 — Dominance guard

**Question.** Does `ancillaryDominanceGuard` actually block income from
dominating a season at a live boundary?

## Source evidence (source-verified)

- Definition: `src/farmbench/engine/ancillary-income.ts#ancillaryDominanceGuard`
  (~183–193) returns `true` when `grossCents >= phaseAncillaryCapCents(phase)`
  **or** `seasonIncomeCents >= seasonCapCents` (default
  `SEASON_ANCILLARY_CAP_CENTS` = 4,000,000).
- Live caller (only one): `src/farmbench/tools/registry/finance.ts`
  `record_ancillary_income` (~3001–3005) computes `dominanceTripped`.
- Downstream use of that verdict: `dominanceBlocked = dominanceTripped &&
  (remainingCap === 0 || remainingSeasonCap === 0)` (3017–3018); it is only
  written into result `data` (3066–3067, 3222–3223) and gates a high-severity
  `ANCILLARY_DOMINANCE` notice (3165–3182).
- Actual clipping: `recordedCents = Math.min(capped.incomeCents, remainingCap,
  remainingSeasonCap)` (3020–3024), where `capped` comes from
  `cappedAncillaryIncomeCents` and `remainingCap`/`remainingSeasonCap` come from
  `phaseAncillaryCapCents` / `seasonAncillaryRemainingCents`.

## What works

- The guard is **live**, not a published orphan: one live caller, invoked on
  every `record_ancillary_income` settlement.
- Income is genuinely bounded at a live boundary: the `min()` clamps cap each
  call and cumulatively within a phase, and the season remainder monotonically
  decreases to zero. Invariants reject a persisted seam above either ceiling.
- A dominance trip emits one high-severity notice per phase when first reached
  (`alreadyRecorded === 0`), so the agent is told the ceiling was hit.

## What is broken / missing for an AI agent

- **The named authority does not enforce anything.** `dominanceTripped` and
  `dominanceBlocked` never change state or refuse a call; they only populate
  `data` and a notice. If the `min()` clamps were removed, the guard would still
  return `true` while unlimited cash posted. Per the audit standard ("a metric
  that cannot change a decision is a finding"), this is a real defect in the
  guard contract, even though observed clipping is correct.
- **The ceiling is not global.** A second live path,
  `src/farmbench/engine/custom-job-market.ts#acceptCustomJob` (~388–411),
  applies `cappedAncillaryIncomeCents` and `seasonAncillaryRemainingCents`
  against `extendedSystems.customJobMarket.settled[].revenueCents`, never
  against `extendedSystems.ancillary.incomeCents`. Both paths are reachable in
  the same season, so the "all ancillary income combined" ceiling can be
  approached twice. This is ranked High in the findings.

## How to fix

Make the guard return a structured decision (e.g.
`{ blocked, reason, recordedCents, remainingPhaseCents, remainingSeasonCents }`)
and have `record_ancillary_income` derive `recordedCents` from it, so one helper
both decides and enforces. Route both settlement paths through one persisted
season counter. Keep the notice as a disclosure of the guard's decision.

**Runtime note.** Not re-probed; static symbol/caller chain only.
