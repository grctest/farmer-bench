# Three-enterprise shared-capacity farmer — agent-readiness v6 audit (re-run)

## Renewal verdict (2026-11-30 current-source trace)

**Current verdict: Partially functional.** **Core gap:** scheduler/capacity resolved; shared-asset cost not allocated per enterprise (F105-01). **Still open:** F105-01 Medium. **Resolved since prior audit:** scheduler arbitration, capacityResourcesForState, ancillary caps, NAV double-count removal.

This renewal supersedes the dated verdict and open-issue summary below; the stage index and historical analysis are retained.



## Verdict

**Partially functional.** Domain activation, one farm-wide capacity pool, deterministic scheduler arbitration and once-per-bucket NAV are live and source-verified. The narrow strategy's defining claim — that three enterprises each debit one shared cooler/generator and that shared costs are allocated once per enterprise — is only partly represented: power and ancillary costs are debited at farm level, with no per-enterprise attribution (F105-01). **Technical support:** near-complete (1 open Medium). **Economic viability:** **Not verifiable** — no authorized fixed-seed 365-day three-enterprise dispatcher probe.

## Audit basis (recorded persona parameters)

- Source-only re-derivation on 2026-11-28, HEAD `b170effbbb0f7473ba89e2949e8633039fece41e`.
- Seed `7`; ruleset `standard`; opening `default mixed farm (dairy + apiary + greenhouse field blocks)`; horizon `365 days (yearIndex 0)`.
- Contended resource: farm-wide crew hours, machine/truck slots and farm power/generator fuel, all derived from one `FarmState`.
- No `bun test`, full check chain, live model or public-dispatcher probe. Runtime behavior **not re-probed**.

## Evidence classes

**source-verified** = direct current-source reads (all findings and checked non-findings). **committed-artifact** = dated `lat.md`/CHANGELOG claims. **runtime-probed** = none. **historical** = earlier audit folders, leads only.

## Stage summary

| Stage | Technical status | Key evidence class | Finding |
|---|---|---|---|
| 1. Activation | Domains derived from state; each contributes work orders | source-verified | none |
| 2. Shared capacity | One farm-wide crew/machine/truck pool | source-verified | none |
| 3. Arbitration | Deterministic sort, queue with resumable path, preemption | source-verified | none |
| 4. Shared asset | One power seam + shared ancillary caps; no per-enterprise attribution | source-verified | F105-01 |
| 5. Settlement | Each bucket counted once in `computeNav` | source-verified | F105-01 (allocation) |

## Now-fixed / resolved since prior audit

- Work-order arbitration, pause/resume and capacity derivation are wired in current `scheduler/` (`scheduler.ts#runScheduler`, source-verified).
- Owner-capacity factor is derived from wellbeing state, not caller input (`capacity.ts#capacityResourcesForState`, source-verified).
- Ancillary income uses shared phase/season caps (`ancillary-income.ts#ancillaryIncomeCents`, source-verified).

Full traces: `stage-1-activation.md` … `stage-5-settlement.md`, `findings-and-fixes.md`, `verification.md`.