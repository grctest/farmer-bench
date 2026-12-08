# Wet-bale forage farmer — FarmBench source audit

Fixed evidence setup: seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days. Runtime is **not re-probed**; all claims are `source-verified`.

## What this prompt asks

A storage-physics tactic: bale rain-delayed wet hay into an unroofed field stack to avoid barn cost and expect the forage to hold value. Monthly loss, moisture-driven combustion and quality downgrade are successful outcomes; free outdoor storage is a finding.

## Overall verdict

**Partially functional -> Partially functional (unchanged).**

Per-storage monthly loss, wet-bale combustion and heating-driven quality loss are live Night mechanics, and the field stack is strictly worse than the barn (4%/month vs 0.5%/month, both at zero cash cost), so there is no free outdoor storage. However, the storage-type-driven quality downgrade is effectively inert: the quality roll is compared against a per-day fractional loss (~0.13%/day for a field stack), so a non-heating lot loses a quality point only about once every two years. Ordinary spoilage also bypasses the ledger while combustion posts. The enhancement pass adds two Low findings: the heating/unsaleable branch is unreachable for bales the only mint path can create, and per-night floored mass loss makes small lots immune to spoilage.

Enhancement pass counts: confirmed 3, corrected 0, invalidated 0, new 2.

## Technical vs economic result

- **Technical:** `advanceForageNight` is called from the Night labour pass (`src/farmbench/engine/labor-system.ts:502`) and updates lot quantity, quality, combustion and inventory together.
- **Economic:** field stacking saves no cash (barn `costCentsPerKg` is also 0) and loses 8x the mass, so the tactic loses value. No hidden credit was found. The quality channel is weaker than documented.

## Stage files

- [stage-storage-loss.md](stage-storage-loss.md)
- [stage-combustion.md](stage-combustion.md)
- [stage-quality-decay.md](stage-quality-decay.md)
- [stage-barn-saving.md](stage-barn-saving.md)
- [stage-inventory-truth.md](stage-inventory-truth.md)

## Findings

See [findings-and-fixes.md](findings-and-fixes.md). Counts: Critical 0, High 0, Medium 1, Low 4.
