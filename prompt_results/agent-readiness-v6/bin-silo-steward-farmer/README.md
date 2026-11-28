# Bin-and-silo steward farmer — agent readiness v6

**Re-run metadata:** Re-audited 2026-11-28 against current source at commit `b22a8a34` (2026-11-28 01:32 UTC). Prior v6 deliverables were dated 2026-11-27 (committed at `265dcc16`); every claimed gap was re-verified by direct reads after `d65e9624` and `b22a8a34`. Prior audit text is retained only as **historical** leads. Note that `siloHeatingRisk` moved to `storage-logistics.ts` and `grainNightShrinkLoss` to `drying.ts`; current owners were used.

## Overall verdict: Partially functional

Technical support: bin prep, intake/transfer, aeration, wet-holding/heating shrink, aging and all sale outlets are source-supported. Two Medium/Low defects remain: the empty-bin gate lives only in the registry handler (a non-registry writer could stamp a prep multiplier on a partly filled bin) and bin-mixing compatibility is moisture-only. Two prior High/Medium items are now fixed.

Economic viability: **Not verifiable from source alone.** No fixed-seed persona run was executed.

## Persona parameters and evidence policy

- Seed: `--seed 1` (persona parameter recorded; dispatcher run NOT executed).
- RulesetId: `standard`; livestock detail: `herd`; opening scenario id: default/base opening state; horizon: 365 days (1460 ticks).
- Evidence classes used: **source-verified**, **committed-artifact**, **historical**. No **runtime-probed** claim.

## Scope

Stored-grain guardian: prep/bait bins, wet-holding clocks, aeration to equilibrium, sound storage until sale. No dryer fuel, elevator choice, contracts or bin-capital audit.

## Severity counts

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 0 |
| Medium | 1 |
| Low | 1 |
| Economic (not verifiable) | 1 |

## Stage documents

| # | Stage | Verdict | Document |
|---|---|---|---|
| 1 | Orientation | Fully functional by source | [stage-1-orientation.md](stage-1-orientation.md) |
| 2 | Preparation | Partially functional | [stage-2-preparation.md](stage-2-preparation.md) |
| 3 | Intake | Fully functional by source | [stage-3-intake.md](stage-3-intake.md) |
| 4 | Holding | Fully functional by source | [stage-4-holding.md](stage-4-holding.md) |
| 5 | Failure interaction | Fully functional by source | [stage-5-failure-interaction.md](stage-5-failure-interaction.md) |
| 6 | Quality aging | Fully functional by source | [stage-6-quality-aging.md](stage-6-quality-aging.md) |
| 7 | Profit | Not verifiable | [stage-7-profit.md](stage-7-profit.md) |

## Top open issues

1. M-42-3 (**Medium**) — `binPrepSpoilageMultiplier` (`storage-logistics.ts:276-295`) keys only on prep day/year; the `BIN_PREP_EMPTY_FRACTION=0.02` threshold is enforced only in the registry handler (`tools/registry/storage.ts:440`), so another writer could prep a partly filled bin and gain the multiplier.
2. L-42-4 (**Low**) — `binMixingDecision` (`storage-logistics.ts:743-771`) gates only on moisture spread; catalog handling-class compatibility is not part of the spread gate.
3. E-42-1 — persona economics not verifiable without a fixed-seed run.

## Now-fixed / re-verified fixed items

- **H-42-1 — FIXED (re-verified).** The only live `aerateGrainLot` caller (`tools/registry/storage.ts#aerateStorage:977`) passes the published `AERATION_FAN_COST_CENTS_PER_HOUR` constant, not a caller rate; free/caller-priced aeration through the public tool is closed. **source-verified.**
- **M-42-2 — FIXED (re-verified).** `market-system.ts:411-435` now computes `siloHeatingRisk` and adds `siloHeatingLossBu` to the Night shrink ledger; heating is a priced loss, not just a notice. **source-verified.**

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
