# Stage 7 — NAV visibility

The agent needs to know whether verified-but-unsettled credit value raises the score it is ranked on. **A scored NAV bucket now exists with a forced-liquidation haircut; the read tool still presents a double-count-style view after settlement.**

## What works

- `defaultEcosystemCreditsCents` (`src/farmbench/engine/scoring.ts:121-142`) values verified, unsettled records through the note-aware `ecosystemCreditsNavCents` (`src/farmbench/engine/ecosystem-markets.ts:385-403`) with a second fallback over `settlementQuoteCents` (`:127-141`), so a run without a catalog pricer still scores the credit.
- The bucket is threaded through the single NAV fold: `RawNavSums.ecosystemCredits` (`:409-411,437`), raw total (`:495`), `NavBreakdown.ecosystemCredits` / `ecosystemCreditsNavCents` (`:474-475,516-517`), asset-total reconciliation (`:783`) and terminal settlement (`:1088`). [[lat.md/scoring#Scoring and benchmark#NAV and outcomes]]
- Forced liquidation applies a 0.5 haircut (`FORCED_LIQUIDATION_HAIRCUTS.ecosystemCredits` and `.ecosystemCreditsNavCents`, `:578-579`) while the holding basis applies 1 (`:606-607`), so the credit bucket obeys the dual-basis contract.
- Settled records are excluded by the `note: 'credits settled'` checks in both scorers (`ecosystem-markets.ts:391-394`; `scoring.ts:128-133`), avoiding score-level double counting with cash.

## What is broken or missing for an AI agent

- **F-02 — `get_ecosystem_markets` ignores the settlement note.** It computes `navCents` with the status-only `ecosystemNavCents` (`advanced-systems.ts:196-197`; `ecosystem-markets.ts:562-570`) and sums `totalNavCents` (`:209-212`), so the agent sees credit value outstanding after cash has landed. If a future consumer wired this read view into scoring, cash and credits would both count the same value.
- **F-02 — the alias bucket name is duplicative.** `NavBreakdown` carries both `ecosystemCredits` and `ecosystemCreditsNavCents` with identical values (`:474-475,516-517`) and haircuts (`:578-579,606-607`); an agent reading both fields cannot tell them apart and may double-add them.
- No tool publishes the bucket's holding and forced-liquidation value or the 0.5 haircut; `buildObservation` only exposes `externalities.ecosystemCredits` as a verified-record count (`src/farmbench/engine/observe.ts:988`, `observe-views.ts:920-932`), not cents.

## How to fix

1. Make `get_ecosystem_markets` use the note-aware helper (or zero `navCents` for `note:'credits settled'`) and return `settled: true` per record so the view matches scoring.
2. Collapse or clearly document the `ecosystemCredits`/`ecosystemCreditsNavCents` alias pair, emitting one authoritative bucket value plus both basis values.
3. Add a `creditNavCents` / `creditForcedNavCents` field to `Observation.sales.ecosystem` so the agent can see the scored value without importing `scoreFarmRun`.

## Evidence

Source-verified: `scoring.ts:121-142,409-411,437,474-475,495,516-517,578-579,606-607,783,1088`; `ecosystem-markets.ts:385-403,562-570`; `advanced-systems.ts:190-215`; `observe.ts:988`; `observe-views.ts:920-932`. [[lat.md/scoring#Scoring and benchmark#NAV and outcomes]] No fixed-seed probe result is available (F-09).
