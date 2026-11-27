# Stage 4 — Phase caps

The agent needs per-phase caps enforced at settlement so custom income remains a buffer rather than a dominant strategy. **Caps, season ceiling and dominance notices are all live at settlement; the agent just cannot see the remaining headroom before it commits.**

## What works

- `PHASE_CAP_CENTS` publishes morning 6,000 / afternoon 9,000 / evening 4,500 / night 3,000 cents (`src/farmbench/engine/ancillary-income.ts:22-27,46-52`), and `SEASON_ANCILLARY_CAP_CENTS` is 4,000,000 (`:34`) with `seasonAncillaryRemainingCents` (`:37-42`).
- `cappedAncillaryIncomeCents` (`ancillary-income.ts:72-80`) is called live at `src/farmbench/tools/registry/finance.ts:1785`, and `recordedCents` is the min of the capped income, remaining phase cap and remaining season cap (`finance.ts:1779-1790`). [[lat.md/validity#Validity#Exploits, metamorphic, and counterfactual]]
- `ancillaryDominanceGuard` (`ancillary-income.ts:190-200`) is called with gross, phase, season income and season cap (`finance.ts:1767-1771`); when a cap is fully exhausted it raises a high-severity notice with a deduplicated id (`:1957-1974`) and sets `dominanceBlocked` (`:1783-1784`).
- The handler persists `incomeCents`, `capYearIndex`, `capDay`, `capPhase` and `recordedThisPhaseCents` (`finance.ts:1975-1984`) and returns all cap figures in `data` (`:1996-2014`), so the settlement result itself is auditable.

## What is broken or missing for an AI agent

- **F-04 — no pre-trade cap view.** The observation slice reports `capCents` as season-to-date income (`observe-views.ts:776`) rather than `phaseAncillaryCapCents`/`remainingCap`; an agent cannot plan how many jobs it can still book this phase without calling settlement first.
- **F-02 — cap exhaustion changes the meaning of an `OK` result.** When the phase cap is full, `recordedCents === 0`; if costs and liability are also zero, the handler returns `OK` with a bare cap/dominance envelope (`finance.ts:1850-1870`) and no late-liability or standing fields (see stage 5).
- **F-01 — the cap can be reached with caller-priced work.** Because no offer is required by default (stage 2), the cap enforces only a quantity limit on a self-selected rate; the published 6,000-cent morning cap is not tied to any posted offer. [[lat.md/validity#Validity#Exploits, metamorphic, and counterfactual]]

## How to fix

1. Publish `phaseCapCents`, `recordedThisPhaseCents`, `remainingPhaseCapCents`, `remainingSeasonCapCents` and `dominanceTripped` in `Observation.sales.customHire` from the same `extendedSystems.ancillary` seam used by settlement.
2. Return the cap/dominance envelope on every call, including the early-return path, with explicit `liabilityCents` and `standingHit` fields.
3. Combine with F-01 so capped income is always derived from a posted offer.

## Evidence

Source-verified: `ancillary-income.ts:22-42,46-52,72-80,190-200`; `finance.ts:1767-1790,1850-1870,1957-1984,1996-2014`; `observe-views.ts:764-779`. [[lat.md/validity#Validity#Exploits, metamorphic, and counterfactual]] No fixed-seed probe result is available (F-10).
