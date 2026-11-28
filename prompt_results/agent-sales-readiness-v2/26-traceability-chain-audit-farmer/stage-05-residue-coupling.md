# Stage — Residue coupling

Audit lens: Lot lineage and custody records should reduce sale risk and rejection.

## What this stage checks

Does lineage influence the residue outcome through the public surface?

## Sources consulted (re-run)

`src/farmbench/engine/food-safety.ts#residueTestOutcome:132`; `tools/registry/food-safety-residue-lab.ts:128`

Design intent: `lat.md/compliance-trade.md`, `lat.md/crops.md`, `lat.md/enterprise-economics.md`.

## Verified result

WORKS — lineage changes the seeded residue draw. The prompt's cited path (`registry-livestock-sales.ts#residueTestOutcome`) is stale.

## Findings

Linked findings: [F-02](findings-and-fixes.md#f-02)

## Fix pointer

Correct the citation in the audit record; no code change required.

Evidence labels and probe limits: see [findings-and-fixes.md](findings-and-fixes.md) and the [README](README.md).
