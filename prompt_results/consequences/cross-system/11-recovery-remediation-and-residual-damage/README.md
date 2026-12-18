# Consequence audit 11 - recovery, remediation and residual damage

## Scope

Paid, bounded recovery and the residual damage it leaves behind. The chain under test runs from an existing consequential state (disease/withdrawal, spray residue, machine wear, wet grain, paused order, removed head/block, dead stock, refused lot) through a reachable recovery action, its real cost and bounded gain, to residual damage that still governs re-sale price and survives replay and year rollover.

Subject only: recovery, remediation and residual damage. Production, weather and general valuation appear only as coupling paths.

## Run identity

| Knob | Value |
|---|---|
| Seed | `1` (repeat seeds `2`, `3` for structural claims) |
| Ruleset | `realism_v1` (the only ruleset; source-verified `src/farmbench/engine/run-config.ts#resolveRunConfig`) |
| Opening scenario | canonical `standard` opening (`src/farmbench/engine/state/opening-scenarios.ts#CANONICAL_OPENING_ID`) |
| Observability / detail | `full`; the prompt default livestock detail is `herd`, but current source forces `individual` (`resolveLivestockDetail`) - recorded, not silently changed |
| Perturbation | `baseline` |
| Difficulty | `standard` |
| Stance | `pragmatist` |
| Horizon | 365 days; 730 days for residual-damage, re-sale and year-boundary claims |
| Runtime | **not re-probed**; no probe was authorized. No tests, lint, typecheck, `lat check`, full checks or live providers were run |

## Evidence classes

- **source-verified** - read directly from `src/farmbench/**` in this session.
- **committed-artifact** - from `lat.md/`, root `README.md` or `CHANGELOG.md`.
- **historical** - prior `prompt_results/` audits, used only as leads.
- **runtime-probed** - none in this report.

## Overall verdict: Partially functional

Recovery is mostly honest and bounded, but two High gaps break the residual-damage contract:

- A persisted residue-test failure bricks the lot: every consumption outlet refuses it, `run_residue_test` refuses to re-test, and `disposeRefusedLot` does not recognise the residue result, so there is no lawful disposal. (H-01)
- A residue-failed raw lot can be consumed by `processValueAddedBatch`, whose finished good does not inherit the failure, so a condemned lot can be laundered into a saleable finished good. (H-02)

The rest of the recovered surfaces hold: treatment keeps a real withdrawal and the sale gate reads it; cleaning one sprayer cannot erase another machine's field debit; drying conserves dry matter and prices the persisted post-dry grade; repair is once-keyed and keeps hours/age residual loss; culling uses a balanced proportional write-down; a replacement herd inherits outstanding withdrawal, quarantine and disease stamps; residue NAV is capped at ±10,000 cents; and ledger once keys plus snapshot hash verification make settlement durable.

## Technical-support result: Partially functional

All recovery actions named by the prompt are registered, reachable and persist their first effect. No harness fault, unbalanced posting or replay double-post was found in the sampled settlement paths. Two source-verified consequence defects (H-01, H-02) and several weaker-contract defects remain; they are consequence bugs, not harness crashes.

## Economic result: Partially functional

Most remedies are net-cost or bounded: drying pays fee, fuel and shrink; cleaning pays 4,000 cents; disposal pays the duty; culling removes proportional book value. Three economic leaks were found: repair quotes and repair NAV gains use different valuation scales so `repairNetNavCents` is positive below 75% condition (M-03); the generic `manage_livestock action:treat` cure and withdrawal stamp post no cash or inventory cost (M-05); and a residue write-down disappears when the failed lot is processed (H-02). A failed residue lot can also strand capital with no disposal exit (H-01).

## Coverage caveats

- No runtime execution: every verdict is source-derived or committed-artifact. Seeded draws, exact cents and exact hashes are not claimed.
- The prompt's "fail then pass a residue test" case is not reachable on one lot: persisted residue results are immutable and `run_residue_test` refuses a second screen (`food-safety-residue-lab.ts#cancelResidueTest`/`runResidueTest`). The cap is verified across lots instead.
- `web-client.md` and `operator-dashboard.md` were read for completeness; they hold no engine settlement authority.
- Prior reports in this folder were read after the source work and treated as historical leads only.

## Deliverables

`README.md`, `gate-01-triggerable-and-reachable.md` ... `gate-10-repeatable-and-economical.md`, `causal-chain-matrix.md`, `findings-and-fixes.md`, `verification.md`.
