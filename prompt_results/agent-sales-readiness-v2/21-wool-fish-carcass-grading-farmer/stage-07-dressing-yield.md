# Stage — Dressing yield

Audit lens: Lot grades and dressing yields set animal-product value; check which products and grading paths actually exist.

## What this stage checks

Do lots with different yields realize different cash under `--seed 1`?

## Sources consulted (re-run)

`src/farmbench/tools/registry/markets.ts:1245,1251,1255`; `tools/livestock/registry-livestock-depth.ts:143`

Design intent: `lat.md/livestock.md`, `lat.md/enterprise-economics.md`, `lat.md/catalog-domains.md`.

## Verified result

FAIL — yields are literals (0.62 beef, 0.74 pork, 0.72 broiler) with a second 0.74 book-value literal; no `dressingYieldPct` symbol exists anywhere in `src/`, so there is no state or tool path to vary yield.

## Findings

Linked findings: [F-01](findings-and-fixes.md#f-01)

## Fix pointer

Persist a state-derived yield on the herd/lot seam, surface it in observation, and use it in both payout paths.

Evidence labels and probe limits: see [findings-and-fixes.md](findings-and-fixes.md) and the [README](README.md).
