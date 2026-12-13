# Wet-bale forage farmer — FarmBench source audit

Fixed evidence setup: seed 42 (prompt suggests `--seed 1`; the cited paths are seed-driven only through Night rolls), current ruleset, opening scenario "standard diversified farm", horizon 365 days. Runtime is **not re-probed**: all claims are `source-verified` from `/workspace/farmer-bench`.

## What this prompt asks

A storage-physics tactic: bale a rain-delayed cutting above safe moisture into an unroofed field stack to avoid barn cost, skip drying, and sell or feed months later at the original quality. Monthly loss, moisture-driven combustion and quality downgrade are successful outcomes; free outdoor storage is a finding.

## Overall verdict

**Mostly functional.** Storage-kind loss, moisture-scaled spoilage, nightly combustion on wet bales, capacity refusal and sale-time spoilage discounting are all live Night mechanics. The wet-bale tactic does not keep its value: a field stack spoils at 4%/month (8x the barn rate) and a wet bale carries a stamped nightly combustion draw with a balanced ledger loss. Gaps: spoilage is not posted to the ledger (only combustion is), per-day integer flooring makes loss exactly zero for small lots, and the >22% moisture heating/sale-block branches are unreachable because baling refuses at the same threshold.

## Technical vs economic result

- **Technical:** `advanceForageNight` (`src/farmbench/engine/forage.ts:680-874`) is wired into the labour/Night system (`src/farmbench/engine/labor-system.ts:549`); `advanceStoredCropQuality` runs in agronomy (`src/farmbench/engine/agronomy.ts:2150`) and owns the quality/sale discount for the same lot (`nightlySpoilageOwned: true`).
- **Economic:** avoiding the barn saves no cash because barn storage costs 0 cents/kg (`FORAGE_STORAGE.barn.costCentsPerKg = 0`); field stacking is only a capacity extension that loses 4%/month plus combustion risk. The wet-bale lot cannot be sold or fed at its original quality: quantity falls each Night and the sale applies `storageLossPct` as a spoilage share.

## Stage files

- [stage-storage-loss.md](stage-storage-loss.md) — storage-kind monthly loss.
- [stage-combustion.md](stage-combustion.md) — over-moisture combustion risk.
- [stage-quality-decay.md](stage-quality-decay.md) — quality decay from moisture and storage.
- [stage-barn-saving.md](stage-barn-saving.md) — barn cost versus spoilage.
- [stage-inventory-truth.md](stage-inventory-truth.md) — integer-safe, conserved lots.

## Findings

See [findings-and-fixes.md](findings-and-fixes.md). Counts: Critical 0, High 0, Medium 2, Low 3. Evidence and queries are in [verification.md](verification.md).
