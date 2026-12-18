# Apple orchard block — FarmBench individual-entity readiness audit

Entity: the `apple` perennial block (Apple orchard; 900 chill hours; dormancy 350–70 wrap; thinning 100–160; bearing at 4 years; 1,800,000¢/acre establishment; 20,000 lb/acre at 45¢/lb; target load 65; biennial strength 0.18).
Prompt: `prompts/plan-prompt/perennial-01-apple-orchard.md`.
Audit mode: **source-only**. No tests, no check chain, no live model provider, no fixed-seed dispatcher probe (operator authorization not given). Runtime behavior was **not re-probed**.

## Persona / configuration record (declared, not probed)

| Field | Value |
|---|---|
| Seed | `1` (fixed; declared for this audit, not executed) |
| Ruleset | `realism_v1` (catalog-backed id at `src/farmbench/engine/run-config.ts:233`) |
| Opening scenario | canonical `standard` (365-day farm) |
| Horizon | 365 days / 1 crop year / 4 phases per day (1,460 ticks) |
| Agent stance | Establish one apple block as a NAV-bearing capital asset; train/prune/thin; check bearing gate; record advisory yields; track block NAV; be told honestly that no apple fruit can be sold in one run. |

## Overall verdict

**Partially functional.**

- **Technical support — fully functional for the reachable 365-day portion.** Stages 1–4, 6, 10 and 11 pass all applicable gates (source-verified). Stage 5's bearing gate is correct and honest. Stage 7 (harvest/grade) and stage 8 (sale/outlet) are fully implemented but not reachable for `apple` inside one scored run. Stage 9 (NAV/value/removal) is consistent in current source: the net structure contribution to `computeNav` equals the removal salvage basis.
- **Economic viability — not verifiable.** A 4-year bearing horizon against a 1-year horizon means **no apple fruit sale inside a single 365-day run**; the block is a capital/NAV play. The source discloses this through `get_perennial_profiles` (`noMonetizationPath`, `inHorizonSaleOutlet: null`), `get_perennial_status` (`paybackBeyondHorizon`, `horizonWarning`) and `perennialBlockView` (`bearsWithinHorizon: false`). No fixed-seed multi-year orchard lane was executed, so no profitability claim is made.

## Evidence classes used

- **source-verified** — derived directly from current source/docs in this session.
- **committed-artifact** — a dated committed artifact/doc, not proof of today's behavior.
- **runtime-probed** — none in this audit (no probe authorized).
- **historical** — prior `prompt_results/` report claims, treated as leads only.

## Stage index (one document per section-3 stage)

| # | Stage | Result | Document |
|---|---|---|---|
| 1 | Identity, catalog exclusion and discovery | fully functional | [stage-01](stage-01-identity-catalog-discovery.md) |
| 2 | Establishment and block creation | fully functional | [stage-02](stage-02-establishment-block-creation.md) |
| 3 | Training system and crop load | fully functional | [stage-03](stage-03-training-system-crop-load.md) |
| 4 | Dormant pruning and annual work | fully functional | [stage-04](stage-04-dormant-pruning-annual-work.md) |
| 5 | Multi-year maturation and bearing gate | fully functional (gate); economic caveat PA-01 | [stage-05](stage-05-multi-year-maturation-bearing-gate.md) |
| 6 | Yield factor mechanics | fully functional | [stage-06](stage-06-yield-factor-mechanics.md) |
| 7 | Harvest and grade | implemented; not reachable for apple in 365 days | [stage-07](stage-07-harvest-and-grade.md) |
| 8 | Sale and outlet gates | implemented; not reachable for apple in 365 days | [stage-08](stage-08-sale-and-outlet-gates.md) |
| 9 | NAV, value and removal | fully functional (PA-02 resolved) | [stage-09](stage-09-nav-value-removal.md) |
| 10 | Alerts and observation | fully functional | [stage-10](stage-10-alerts-and-observation.md) |
| 11 | Failure modes and recovery | fully functional | [stage-11](stage-11-failure-modes-recovery.md) |
| 12 | Profit, invariants and repeatability | not verifiable (no runtime probe) | [stage-12](stage-12-profit-invariants-repeatability.md) |

Other deliverables: [findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md). (`stages.md` is a legacy index stub pointing here.)

## Findings at a glance

- **PA-01 — High (open):** the 4-year bearing gate forbids any apple harvest/sale inside the 365-day scored horizon. Disclosure is honest; this is a product/economic limitation, not a settlement defect.
- **PA-04 — Low (open):** no fixed-seed multi-year orchard economics lane, so economic viability cannot be verified from source alone.
- **PA-02 — Resolved since prior audit:** NAV structure basis and removal salvage now converge (net NAV structure contribution = `resaleValueCents` = salvage).
- **PA-03 — Resolved since prior audit:** no age-based salvage claim exists in current `lat.md` or source; the tool description explicitly says "(no age adjustment)".
- Earlier P-01/P-02/P-03/P-04 and frost/chilling authority items are verified resolved; see [findings-and-fixes.md](findings-and-fixes.md#resolved-since-prior-audit).
