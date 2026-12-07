# Fish pond consequence audit

## Scope
The **non-catalog** bounded enterprise implemented in `engine/animal-enterprises.ts`: inventory
product id `fish`, work-order `cropId: 'fish'`, generated pond ids `POND-<yearIndex>-<n>` and lot ids
`FISH-<pondId>-<year>-<day>`. `fish` is **not** an `ANIMAL_ID` (`ANIMAL_IDS`/`ClosedAnimalIdSchema`
reject it). Audited: build/stock/care/aerate/treat/repair, Night growth/mortality/water/oxygen/disease,
harvest, sale and lien guard. No source, tests, catalogs, config or `lat.md/` were modified.

## Run identity (fixed evidence setup)
- seed `42`, ruleset `standard`, opening scenario "standard diversified farm", horizon `365` days
  (730 for pond carry-over), observability `full`, livestock detail `herd`, perturbation `baseline`,
  difficulty `standard`, stance `pragmatist`.
- **Runtime not re-probed.** No dispatcher probe was authorized.

## Evidence classes used
source-verified (all claims); committed-artifact none; runtime-probed none; historical none relied on.

## Overall verdict
**Partially functional.**

- **Technical support: partially functional.** The pond loop is real and wired: capital structure,
  stocking caps, Night mortality/growth/water/oxygen/disease, paid aeration/treatment/repair, harvest
  work order, lot grading and sale all have live callers. Three defects: the advertised
  `fishLienSaleGuard` is never called by the fish outlet; grade-C fish lots are refused everywhere with
  no lawful disposal outlet; and the fish-outlet refusal readout omits harvested grade-C lots.
- **Economic result: functional but thin.** `FISH_CENTS_PER_LB = 500` (provisional, catalog-bound),
  capital `400,000c/acre`, fingerling 200c + feed 100c each. A healthy cycle can clear a margin, but
  per-Night structure wear (2-10 condition points) can consume much of the capital basis over one
  120-day grow-out and requires paid repair.

## Coverage caveats
- Non-catalog identity: `fish` exists only as an enterprise/product id; no catalog animal, species or
  honey-style buyer gate applies.
- No probe: exact survival, revenue and 730-day outcomes are source-derived arithmetic.

## Files
`gate-01..10`, `causal-chain-matrix.md`, `findings-and-fixes.md`, `verification.md`.
