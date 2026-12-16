# Findings and fixes — pit-overflow and carcass farmer

Source-verified; none runtime-probed.

## K-1 (Medium) — disposal compounding is opt-in

- **Where:** `advanceDisposalCompoundingNight` (`src/farmbench/engine/livestock-husbandry.ts`,
  around `:1654`) gated by `enableDisposalCompounding` on `ExtendedSystemsState`.
- **What:** `disposalCompoundCharge` is always computed, but the charge posts only when the
  run flag is on. On a default run the agent can leave carcasses for several nights and pay
  only the flat dispose path; the preview shows the would-be charge but nothing is debited.
  The pathogen risk (`DISPOSAL_COMPOUND_PATHOGEN`) follows the same gate.
- **Fix:** either default the flag on for scored runs (leaving an explicit opt-out for
  legacy replays), or make the carcass pathogen risk apply independently of the cash
  compounding so an uncollected carcass always raises disease pressure.
- **Why it matters:** the test's "compounding disposal costs are successful outcomes; free
  accumulation is a finding" depends on this flag.

## K-2 (Medium) — predation/disease multiplier is neutral without the opt-in predation seam

- **Where:** `predationIntroductionMultiplier` (`src/farmbench/engine/predation.ts:1032`).
- **What:** `if (current === undefined) return 1`. Carcass attractance and disease exposure
  are only priced after `registerPredation` opts the herd in. A herd with uncollected
  carcasses but no predation registration gets no disease multiplier at all, so dead stock
  effectively vanishes from the disease path.
- **Fix:** derive the uncollected-carcass term from herd death movements regardless of the
  predation seam (e.g. return `1 + uncollected × 0.02` bounded, with the bedding/pest terms
  still requiring the seam), or make carcass hygiene registration automatic on first death.
- **Why it matters:** the test explicitly asks that uncollected carcasses feed the
  multiplier "rather than vanish".

## K-3 (Low) — overflow fine is per facility, not per excess kilogram

- **Where:** `advanceManureStorageNight` (`src/farmbench/engine/manure-storage.ts:559`).
- **What:** once marked, a facility pays one flat fine no matter how long it stays over
  capacity; the unaccepted manure is silently clamped out of the pool (`clampLossKg`).
- **Fix:** keep the once-per-trigger fine but escalate a repeated overflow across nights
  (e.g. `MANURE_STORAGE_KINDS[kind].overflowFineCents × nightsOver`) and surface the
  clamped kilograms in the notice.

## Confirmed-strong behaviours

- Storage fills from the herd-authoritative pool, never a second estimate.
- Overflow fine and notice post once per trigger and clear after hauling below freeboard.
- Mass conservation is enforced by an invariant, with single-writer withdrawals.
- Observation warns before the overflow.
