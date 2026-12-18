# `grape` vineyard block — FarmBench individual-entity readiness audit

Entity: the `grape` perennial block (Vineyard; 700 chill hours; dormancy 345–60;
thinning 110–170; bearing at 3 years; 2,200,000¢/acre establishment;
8,000 lb/acre at 80¢/lb). Prompt: `prompts/plan-prompt/perennial-02-vineyard-grape.md`.
This is a source-first re-audit of the current code; the files previously in
this folder were treated as historical leads only and have been overwritten.

## Persona and scope record

- **Fixed seed:** `1` (declared, not probed).
- **Ruleset:** `realism_v1` (published id in `engine/run-config.ts#...rulesetId`).
- **Opening scenario:** canonical `standard` opening.
- **Horizon:** 365 days = 1 crop year (`PERENNIAL_RUN_HORIZON_YEARS = 1`).
- **Runtime probe:** none. No fixed-seed dispatcher probe was authorized, so all
  runtime-success claims are withheld. No tests, check chain, CI or live provider
  were run; no source, test, catalog, config or `lat.md/` file was modified.

## Evidence legend

- **source-verified** — read from current source/docs in this session.
- **committed-artifact** — a committed file older than this session (profiles,
  manifests, prior reports); evidence of what was written, not of today's behavior.
- **runtime-probed** — a real dispatcher/engine run. **None in this audit.**
- **historical** — a finding or claim carried from a prior audit/prompt, used only
  as a lead.

Arithmetic derived from source can prove an impossibility (e.g. no in-horizon
grape sale); it cannot prove that a dispatcher path succeeds.

## Verdict

- **Overall: Partially functional.**
- **Technical support:** establishment, training-system economics, once-yearly
  prune/thin, bounded yield factor, grade-based harvest, book-value instant sale
  and lien-gated removal are implemented and reachable. The three-year bearing
  gate makes an in-horizon grape sale impossible, and a small set of alert,
  next-tool, no-op, disclosure and outlet-gate defects remain.
- **Economic viability:** **not established**. A bearing grape block is a
  capital/NAV play: no fruit can be sold inside one 365-day run. One seed cannot
  establish entity profitability; no economic lane was probed.

## Stage index (section 3)

| # | Stage | Result | Document |
|---|---|---|---|
| 1 | Identity, catalog exclusion, discovery | fully functional | [stage-01](stage-01-identity-catalog-exclusion-discovery.md) |
| 2 | Establishment and block creation | fully functional | [stage-02](stage-02-establishment-block-creation.md) |
| 3 | Training system and crop load | partially functional (paid no-op) | [stage-03](stage-03-training-system-crop-load.md) |
| 4 | Dormant pruning and annual work | fully functional | [stage-04](stage-04-dormant-pruning-annual-work.md) |
| 5 | Multi-year maturation and bearing gate | partially functional (horizon) | [stage-05](stage-05-multi-year-maturation-bearing-gate.md) |
| 6 | Yield factor mechanics | fully functional | [stage-06](stage-06-yield-factor-mechanics.md) |
| 7 | Harvest and grade | not reachable in 365 days; mechanics source-verified | [stage-07](stage-07-harvest-and-grade.md) |
| 8 | Sale and outlet gates | partially functional (donation disposal bypass) | [stage-08](stage-08-sale-and-outlet-gates.md) |
| 9 | NAV, value and removal | fully functional in value flow; label drift | [stage-09](stage-09-nav-value-removal.md) |
| 10 | Alerts and observation | partially functional (lateness / next-tool) | [stage-10](stage-10-alerts-and-observation.md) |
| 11 | Failure modes and recovery | partially functional (lien/donation, lean rejections) | [stage-11](stage-11-failure-modes-recovery.md) |
| 12 | Profit, invariants and repeatability | not verifiable; NAV capital path source-verified | [stage-12](stage-12-profit-invariants-repeatability.md) |

[findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)

## Entity anchors (source-verified)

- `src/farmbench/engine/perennial-blocks.ts#PERENNIAL_PROFILES.grape` —
  chill 700, dormancy 345–60, thin 110–170, bearing 3, biennial 0.07, target
  load 70, establishment 2,200,000¢/ac, prune 28,000¢/ac, thin 26,000¢/ac,
  8,000 lb/ac, 80¢/lb.
- `#perennialBlockFactor` base `0.25 + age/(bearingAgeYears×1.5)`, unpruned
  ×0.85, overload ×(1−min(0.25,(load−target)×0.005)), biennial ×(1−0.07) on
  non-advisory/non-skipped history, frost and health terms, noise
  ×(0.97+noise×0.03), clamp [0.6, 1.2], rounded to 1e−3.
- `#harvestBlock` → `NOT_BEARING` while `yearIndex − establishedYearIndex + 1 < 3`,
  `FRUIT-<fieldId>-<year>` lot, grade 0.85/0.7 thresholds.
- `#sellPerennialFruitLot` → `round(lot.valueCents / lot.quantity)` disclosed
  price, `revenueCents = lot.valueCents`, `lienSaleGuard`, instant-sale basis.
- `#removeBlock` → removes `PERENNIAL-<fieldId>`, credits worn structure resale
  once, records `salvageBasis`, `navBasisCents`, `removalHaircutCents`.
