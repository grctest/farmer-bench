# Findings and fixes — ecosystem-credit stacking (101)

Ranked per prompt §6. F101-01 (single `['plant']` mapping) is resolved in
current source (stage 01) and is not re-reported.

## F101-02 — Medium: stale operations-log evidence verifies current-year claims

- **Evidence (source-verified):** `ecosystemEvidenceValid` state branch matches
  ops-log rows by action/target/`filedByAgent` with no year/day filter
  (`ecosystem-markets.ts:217-225`); `evaluatePracticeEvidence` likewise
  (`verification.ts:611-616`). Ops-log rows carry `yearIndex`/`day`
  (committed fixture `ecosystem-evidence.test.ts:36-45`). Soil-test/imagery
  branches are current-year (`ecosystem-markets.ts:337-355`) — the ops-log
  branch alone is dateless, so last year's `plant` substantiates this year's
  carbon claim.
- **Exact fix:** in `ecosystemEvidenceValid` (`ecosystem-markets.ts:217-225`)
  require `entry.yearIndex === state.clock.yearIndex` (entries lacking a year
  treated as stale); thread the same year bound through
  `ecosystemFieldPracticeEligible` (`:263-272`) into
  `evaluatePracticeEvidence` (`verification.ts:604-631`) as a required
  `yearIndex` input. Keep soil/imagery checks unchanged.
- **Proposed positive regression:** current-year `fertilize` row + filed
  current-year soil test → water-quality verify accepts, 1yr credits issued.
- **Proposed negative regression:** only a prior-year `fertilize` row (same
  field) → verify rejects (`missing_practice_action:fertilize` /
  `invalid_evidence`), no credits, no payment.

## F101-03 — Medium: two enrollment tools diverge (term, guards, ordering)

- **Evidence (source-verified):** season tool (`programs.ts:988-1153`) is 1y,
  requires practice filed before enrollment, and blocks duplicates/stacking;
  legacy tool (`advanced-systems.ts:1560-1687`) uses catalogue 3–5y terms,
  enrolls with practice evidence merely `pendingEvidence`, and never checks
  duplicates/stacking — a second same-field-year enrollment succeeds, charges
  the registry fee (`:1636-1663`), and is only rejected at verify time with
  the record mutated to `rejected` and the fee sunk.
- **Exact fix:** bring the legacy tool to guard parity in
  `advanced-systems.ts` enroll invoke: after building eligibility, apply
  `ecosystemEnrollmentDuplicate` → `ALREADY_ENROLLED` and
  `ecosystemStackingConflict` → `PROGRAM_CONFLICT` exactly as
  `programs.ts:1037-1072`, before any fee posting. Amend both descriptions to
  state term (1y season vs catalogue years) and the one-programme-per-
  field-year rule. (If a single surface is preferred, hide the legacy tool
  via `providerVisibleTools` exclusion in `registry.ts` — guard parity is the
  smaller fix.)
- **Proposed positive regression:** legacy-tool enroll water-quality after
  filing `fertilize` + soil test → verify + manual settle pays once.
- **Proposed negative regression:** legacy-tool second enroll (different
  programme, same field-year) → `PROGRAM_CONFLICT`, no fee posted, record
  list unchanged.

## F101-04 — Low: one-programme-per-field-year is undisclosed in tool text

- **Evidence (source-verified):** `ecosystemStackingConflict`
  (`ecosystem-markets.ts:287-298`) blocks any second active programme on a
  field-year regardless of distinct practices; committed test pins it
  (`ecosystem-evidence.test.ts:85-134`); lat.md states it
  (`marketing-channels.md:61`). Neither enroll tool description
  (`programs.ts:994-995`, `advanced-systems.ts:1568`) mentions it — the
  "stacking" persona cannot stack on one field, only allocate fields.
- **Exact fix:** documentation-only: add "at most one ecosystem programme per
  field per crop year; allocate different programmes to different fields" to
  both enroll descriptions (symbols above). If product intent changes to true
  stacking, relax `ecosystemStackingConflict` to same-practice only and update
  the committed test — not recommended without a design decision.
- **Proposed positive regression:** enroll carbon on field A, water on field B
  (distinct filed evidence) → both verify and settle.
- **Proposed negative regression:** enroll carbon then biodiversity on field A
  same year → `PROGRAM_CONFLICT` naming the conflicting record (already the
  season-tool behaviour; assert legacy tool matches after F101-03).

## F101-05 — Low: bare verify helpers bypass state-backed evidence

- **Evidence (source-verified):** `verifyEcosystemCredits` passes with
  `practiceVerified:true` and `evidence===undefined`
  (`ecosystem-markets.ts:368-377`); `verifyEcosystemCreditsForYear` calls
  `ecosystemEvidenceValid` without state (`:424`), so shaped-but-invented
  `loggedActions` pass there. Live tool path is safe (stage 02); the scripted
  driver fixture uses the bare helper (`scripted.ts:1082-1088`).
- **Exact fix:** in `verifyEcosystemCreditsForYear`, pass `input.state` as the
  third argument to `ecosystemEvidenceValid` when present; make `evidence`
  mandatory in `verifyEcosystemCredits` (reject when undefined) and update the
  scripted fixture to supply state-backed evidence.
- **Proposed positive regression:** filed current-year `plant` row + matching
  evidence → verified, quote stamped.
- **Proposed negative regression:** `practiceVerified:true` with invented
  `loggedActions:['plant']` against an empty ops-log → rejected,
  `creditsIssued:0`.

## F101-06 — Low: settlement/pin drift between guards

- **Evidence (source-verified):** manual settle guards on `note` only
  (`advanced-systems.ts:1791`) while `ecosystemCreditsSettled` also honours
  `settledYearIndex/Day` (`ecosystem-markets.ts:359-365`); cancel-tool
  `yearsHeld` ignores day-of-year (`programs.ts:1185-1188`) unlike
  `ecosystemYearsHeld` (`ecosystem-markets.ts:826-833`). Consistent today;
  fragile under future paths.
- **Exact fix:** settle tool: reject when `ecosystemCreditsSettled(record)`
  (export it or replicate the two-field check) instead of note-only; cancel
  tool: compute years held via the day-aware helper logic.
- **Proposed positive regression:** Night-settled record → manual settle
  returns `ALREADY_SETTLED`, cash unchanged.
- **Proposed negative regression:** cancel one day short of the permanence
  anniversary in year N+1 → still breach-priced (2×), matching day-aware math.

## S-01 — Low (shared): prompt §1 design-map files do not exist

Same as audit 100: `agent-readiness.md`, `remediation-state.md`,
`entity-readiness-implementation.md`, `navigation.md` etc. are absent from
`lat.md/`. Fix belongs to the prompt template, out of scope here.
