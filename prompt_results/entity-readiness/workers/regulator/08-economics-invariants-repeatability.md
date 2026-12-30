# Stage 8 — Profit, invariants and repeatability

## Scope

Reconcile a fixed-seed year of regulator interactions through any price/term change and
reputation movement, repeat a second season to prove persistence, and report technical support
and economics separately.

## Persona record (no live run)

| Field | Value |
|---|---|
| Seed | `scenario-farm-year` (the seed of `farm-year-1y` in `src/farmbench/runner/scenario-library.ts:86–92`) |
| Ruleset | default (no difficulty tier, no perturbation profile, default `DEFAULT_INSPECTION_PROBABILITY = 0.1`) |
| Opening scenario | `buildStartingState` (`src/farmbench/engine/scenario.ts`) — the `farm-year-1y` opening |
| Horizon | 365 days; extended to 730 days to observe season-2 persistence |
| Runtime probe | **not performed** (operator authorization for a fixed-seed dispatcher probe was not provided) |

Committing the seed, ruleset and horizon is required so a later operator-authorized probe is
reproducible. No claim below rests on a runtime probe.

## Evidence matrix

| Gate | Symbol / detail | Evidence class | Result |
|---|---|---|---|
| Invariant hub | `src/farmbench/engine/tick.ts:122` calls `assertStateInvariants`; `invariants.ts:196` runs `assertReputation` | source-verified | pass |
| Bounds | `assertReputation` (`invariants-community.ts:199–230`) enforces integer 0..100, non-negative counters, timestamps 1..365 | source-verified | pass |
| Snapshot reload | `invariants-standing-reload.ts#assertStandingReloadRoundTrip` (59–78) compares reputation key set and scores after canonical JSON round-trip | source-verified | pass |
| Violation marks | `ReputationState` declares no `violationMarks`; `assertReputation` does not validate it; `adjustReputation` drops it on every write | source-verified | **fail (REG-07)** |
| Cross-year | `reputationAbsoluteDay = yearIndex * 365 + day` (`reputation.ts:60–62`); marks are per-absolute-day, no year reset of the score | source-verified | pass (score persists; a stale mark cannot leak to next year) |
| Season-2 presence | `state.reputation.counterparties` is part of `FarmState`; nothing resets or decays it across the year boundary | source-verified | pass |
| NAV / scoring | `scoring.ts#scoreFarmRun`/`environmentalQualityBreakdown` includes neighbour and landlord standing but **not** regulator standing (`scoring.ts:555, 684`) | source-verified | pass (documented: reputation is not valued into NAV) |
| Cash settlement | Filing fines and inspection fines post through `postLedgerEntry` (`fines` debit / `cash` credit); regulator standing itself posts no ledger entry | source-verified | pass |
| Determinism | inspection draw uses `uniform(seed, 'events', clock.day, rngPhaseCoordinate(yearIndex, phase, 'inspection', entry.id), 0)` (`compliance-night.ts:44–55`) | source-verified | pass (same seed/day reproduces the draw) |
| End-to-end success | a dispatcher run was not executed | not verified | **not verifiable** |

## Source-derived year reconciliation (not a runtime result)

- Regulator standing is neutral 50 at opening, so `regulatorComplianceFactor = 1.0` and buyer
  price/terms multipliers are unchanged. The initial season needs no regulator action to be
  economically neutral.
- One missed fixed-deadline filing (e.g. `acreage_report`, 2,500c/day, cap 75,000c) posts up to
  75,000c to `fines`, and once charges a `recordViolationReputation` hit of −4 (or −12 when the
  penalty reaches the cap). The −12 hit moves the score from 50 to 38, which moves the shared
  buyer factor by `1 + (−0.012 × 0.25) = 0.997` — a 0.3% discount on every later priced sale.
- The strongest standing effect is at score 0: `0.9875`, a 1.25% reduction on price and terms.
  There is no standing-based block; a blacklisted buyer's block is the buyer's own band, not the
  regulator's.
- Because the score is a one-way ratchet (REG-06), a single violation has a permanent, unbounded
  in time but bounded-per-sale cost. For a farm selling 1,000,000c in year 2, the 1.25% ceiling is
  12,500c/year — an order of magnitude below one capped filing fine.
- A second season carries the same `state.reputation.counterparties.regulator` record forward
  (no reset); the `violationMarks` are keyed by absolute day, so they cannot block a new season's
  legitimate hit.
- No harness-fatal path was found: all regulator reads are shape-tolerant (`getCounterpartyReputation`
  falls back to neutral), and the invariant hub validates the record.

## Technical-support result

**Partially functional.**

- Identity, seeding, observation, pricing effect, boundedness, reload persistence and the
  invariant hub are present and source-verified.
- The loop is incomplete for the agent: no positive/compliance-recovery path (`REG-06`), the
  open-violation hint is wrong (`REG-01`), zero-penalty obligations never hit standing (`REG-05`),
  the standing view's filing counter is wrong (`REG-08`), `violationMarks` is unvalidated and
  dropped (`REG-07`), and the documented water-setback escalation is absent (`REG-10`).
- No runtime probe was performed, so "a fixed-seed 365-day run reaches terminal state without
  harness faults" is **not verifiable** from this pass.

## Economic result

**Not re-probed.** Source-derived, economically the regulator is a negligible lever:
- no NAV valuation;
- a bounded 0..1.25% one-way price/terms discount;
- compliance fines are the dominant monetary consequence (2,500c/day to 75,000c cap for
  acreage; 5,000c/day to 100,000c for application records; 7,500c/day to 150,000c for movement
  records, per `compliance-system.ts`).
- Because the discount is permanent and the score cannot recover, the second-season economics are
  strictly worse than the first after any breach, but the absolute amount is small relative to
  fines.

## Status

**Technical support: partially functional. Economic result: not re-probed.** The
`source-verified` evidence supports a bounded, persisted, deterministic mechanism, not a
demonstrated end-to-end profitable loop. Evidence class: `source-verified` only.