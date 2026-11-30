# Findings and fixes — adaptive strategy switching farmer (renewed analysis, 2026-11-30 current-source trace)

Renewed against current `src/` using this prompt's post-remediation implementation notes. Labels: **source-verified** (current-source trace), **committed-artifact** (dated reference only), **runtime-probed: none**, **historical** (prior-audit leads). No live model provider, dispatcher probe, `bun test`, or full suite was run.

## Still open in current source

### F15-02 — Medium — `retire_enterprise target=livestock` returns OK after `state

**Finding (source-verified).** `retire_enterprise target=livestock` returns OK after `state.livestock = []` (`diversification.ts:641-653`) without settling herd-linked inventory lots, work orders, contracts or cash. The apiary branch (654-674) marks contracts `settled` with `fulfilledColonies: 0` and posts no booking-fee settlement, unlike the live no-delivery settlement path in `bees.ts`.

**Fix.** Route livestock retirement through liquidation of remaining `productUnits`/inventory lots and cancellation of herd work orders/contracts with ledger postings; settle apiary contracts through the existing booking-fee `settlementKind` instead of a bare status write.

**Positive regression scenario (proposed).** Retire a flock holding a wool lot and active herd-work session; assert inventory, work orders, contracts and cash settle once with no orphaned seam.

**Negative regression scenario (proposed).** Retire the same enterprise twice; assert `NOT_FOUND` on the second call with no duplicate posting or residual NAV.

## Resolved since the prior audit

- **F15-01 resolved** — `advanceSpeciesChoresNight` is called from `engine/labor-system.ts`, so a mid-season pivot gets its Night pass.

- **F15-03 resolved** — active events are filtered by tick and emitted as alerts with `expiresAtTick`.

- **Opportunity-slice persona-critical slot and relevance re-verified** in current source.

## Verified working (no finding; source-verified)

Current relevant symbols re-opened in `src/`: `src/farmbench/engine/systems.ts#createStandardSystems`, `src/farmbench/engine/scheduler/carry-over.ts#setResumeConditions`, `src/farmbench/engine/scheduler/carry-over.ts#autoResumeDecision`. Changed files: `src/farmbench/engine/systems.ts`, `src/farmbench/engine/scheduler/carry-over.ts`, `src/farmbench/engine/scheduler/index.ts`, `src/farmbench/engine/observe.ts`. Each was confirmed present at its current owner; where a symbol only partially closes a gap, that is recorded on the still-open finding instead of as a closure.

## Evidence limits

All statuses are source-verified; runtime behavior was not re-probed. Committed reference artifacts are dated evidence, not proof of today's dispatcher behavior. Persona profitability is not claimed where no fixed-seed persona driver exists.
