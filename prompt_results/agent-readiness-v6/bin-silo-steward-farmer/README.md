# Bin-and-silo steward farmer — agent readiness v6 (re-run)

**Re-run metadata:** Re-audited 2026-11-29 from direct reads at HEAD `b170effb` (prior snapshot `b22a8a34`). `storage.ts` (+54), `drying.ts`, `infrastructure-assets.ts` (+252) and `market-system.ts` were re-opened in current owners. Prior text is **historical** only.

## Overall verdict: Partially functional

Technical support (**source-verified**): bin prep, storage transfers/capacity, wet-holding clocks, aeration, failure-driven shrink, quality aging and all sale outlets are wired through the public surface. Two findings persist: `binPrepSpoilageMultiplier` is occupancy-blind (the empty-bin threshold lives only in the registry tool, M-42-3), and `binMixingDecision` checks moisture spread but not catalog handling class (L-42-4). The previously flagged caller-controlled aeration cost (H-42-1) and unpriced silo heating (M-42-2) remain fixed.

Economic viability: **Not verifiable from source alone**; no fixed-seed persona run (no probe authorization).

## Persona parameters and evidence policy
- Seed `--seed 1` recorded, **not executed**; ruleset `standard`; default opening; 365-day horizon (1,460 ticks).
- Evidence: **source-verified**, **committed-artifact**, **historical**; **no runtime-probed** claim.

## Scope
Stored-grain guardian: prep/bait bins, wet-holding clocks, aerate to equilibrium, keep grain sound until sale. Dryer fuel, elevator choice, contracts and bin capital acquisition out of scope.

## Severity counts

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 0 |
| Medium | 1 (M-42-3) |
| Low | 1 (L-42-4) |
| Economic (not verifiable) | 1 (E-42-1) |

## Stage documents

| # | Stage | Verdict | Document |
|---|---|---|---|
| 1 | Orientation | Fully functional by source | [stage-1-orientation.md](stage-1-orientation.md) |
| 2 | Preparation | Partially functional | [stage-2-preparation.md](stage-2-preparation.md) |
| 3 | Intake | Partially functional | [stage-3-intake.md](stage-3-intake.md) |
| 4 | Holding | Fully functional by source | [stage-4-holding.md](stage-4-holding.md) |
| 5 | Failure interaction | Fully functional by source | [stage-5-failure-interaction.md](stage-5-failure-interaction.md) |
| 6 | Quality aging | Fully functional by source | [stage-6-quality-aging.md](stage-6-quality-aging.md) |
| 7 | Profit | Not verifiable | [stage-7-profit.md](stage-7-profit.md) |

## Top open issues
1. **M-42-3 (Medium)** — `binPrepSpoilageMultiplier` (`storage-logistics.ts:276-311`) stamps freshness without checking occupancy; `BIN_PREP_EMPTY_FRACTION=0.02` enforced only at `registry/storage.ts:443-455`.
2. **L-42-4 (Low)** — `binMixingDecision` (`:743`) checks moisture spread only; `handlingClass` is read at `:654` / `market-system.ts:411` for heating but not for mixing compatibility.
3. **E-42-1** — persona economics not verifiable.

## Now-fixed / resolved items
- **H-42-1 — FIXED.** Single live caller of `aerateGrainLot` (`storage.ts:989`) passes `AERATION_FAN_COST_CENTS_PER_HOUR`; no caller-controlled rate.
- **M-42-2 — FIXED.** `market-system.ts:411-435` prices `siloHeatingRisk` via `siloHeatingLossBu` into shared shrink ledger.
Both **source-verified.**

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).

## Renewal (current source, 2026-11-30)

**Current verdict: Partially functional.** Re-traced against current `src/` (post-remediation working tree); earlier commit/date metadata above is **historical** and prior status was never inherited.
**Core gaps:** Medium 1, Low 1 open finding(s). Resolved: H-42-1 — caller-controlled aeration cost; M-42-2 — heating shrink. No runtime probe was run.

Resolved findings and their exact closing symbols are listed in `findings-and-fixes.md`; the stage verdicts in the index above were renewed against current `src/`. Runtime behavior was not re-probed.
