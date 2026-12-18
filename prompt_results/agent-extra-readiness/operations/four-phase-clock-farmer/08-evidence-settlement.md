# Stage 8 — Evidence and settlement

**Agent question:** does a fixed-seed 365-day year produce observable evidence that 1460 canonical
ticks hold, or is the count cosmetic?

## Documented contract (committed-artifact)

- `lat.md/validity.md#Publication gates`: "V5 (`evaluateReference`) enforces the one-crop-year
  horizon" and its check is derived from the clock contract — `REFERENCE_TICKS` = 365 days × phases.
- `lat.md/validity-evidence.md`: `scripts/check-reference-year.ts` verifies the committed 365-day
  scripted result against a fresh dispatcher run; `docs/reference/scripted-year-baseline.json` records
  fixed-seed results.
- `lat.md/runner-internals.md#Scripted dispatch`: `runDispatcherNoopYears` requests `years * 1460`
  steps and returns `finalHash`/`navCents`.
- `lat.md/architecture.md#Run lifecycle`: phase commits append day-log, snapshot and transcript rows;
  `verifyRunArchive` rebuilds and compares canonical hashes.

## Source evidence (source-verified)

- `src/farmbench/validity/gates.ts`: `REFERENCE_CROP_YEAR_DAYS = DAYS_PER_CROP_YEAR` (line 20),
  `REFERENCE_TICKS = REFERENCE_CROP_YEAR_DAYS * PHASES.length` (line 22), and
  `#evaluateReference` (lines 933–945) requires `reference.ticks === REFERENCE_TICKS` plus a finite,
  viable NAV. The literal 1460 is never used here — it is derived from the clock contract.
- `src/farmbench/persistence/run-store.ts#commitPhaseImpl` (line 1296) chooses a snapshot when
  `tick === TICKS_PER_CROP_YEAR`, so the year boundary is a persisted checkpoint.
- `src/farmbench/runner/dispatcher-scripted.ts#runDispatcherNoopYears` (lines 45, 82, 88–99) drives
  exactly `years * 1460` ticks and returns `finalHash`/`navCents` — a reproducible tick-count chain
  (but with a duplicated literal, F4).
- `src/farmbench/engine/observe.ts#buildObservation` (lines 4332–4336) publishes `tick`, `yearIndex`,
  `day`, `phase`, `date`; an agent can see the final coordinate, but there is no derived
  `ticksIntoYear`/`ticksRemainingInYear` field (F5).
- `src/farmbench/engine/facade.ts#stateHash` / `core/canonical.ts#canonicalHash` give each committed
  state a canonical digest; the attempt manifest (`season/attempt.ts`) seals it with outcome/score.
- No artifact in the attempt manifest or observation asserts `committed phase records === 1460`.

## What works

- The 1460 figure is derived from `DAYS_PER_CROP_YEAR * PHASES.length` in the V5 gate and from
  `TICKS_PER_CROP_YEAR` at the snapshot boundary — not a magic literal on the validity/tick path.
  The no-op driver's hash chain is reproducible in principle from the seed-addressed systems.

## What is broken or missing for an AI agent

- **F5 (Info):** the 1460 count is inferable but not an observable guarantee. There is no
  attempt-level assertion or field stating that exactly 1460 phase records were committed, and no
  derived in-year tick counter in the observation. Fix: during evidence collection assert
  `committed phase records === TICKS_PER_CROP_YEAR` and attach the count to the attempt manifest;
  add `ticksIntoYear`/`ticksRemainingInYear` to `buildObservation` from `TICKS_PER_CROP_YEAR`.
- **F4 (Low, shared with stage 2):** the no-op driver's `years * 1460` literal could drift from the
  constant. Fix: use `TICKS_PER_CROP_YEAR`.
- **Not re-probed:** no fixed-seed run was executed here, so "the count holds" is a static contract
  conclusion, not an observed digest comparison.

## Verdict

**WORKING contract, weak attempt-level evidence.** The clock is correct; the 1460 count is derivable
but not directly asserted/observable as an artifact (F5, F4). No runtime probe was run.
