# 63 - Flower grade premium farmer audit

Lens: `florist_a` / `florist_b` / `florist_c` / `cull` haircuts come from the lot,
interact with buyer standing, and cannot be regraded by a caller at sale time. Source-only
audit of the current working tree; no dispatcher probe was run (batch rules forbid it),
so findings cite file/symbol pairs with their live-caller chains.

- Fixed seed for the intended probe: `--seed 1` (not executed).
- Intended probe command: `bun run farmbench smoke --seed 1`, then `sell_direct`
  (`channel: florist_direct`) and `settle_specialty_contract` with a forged `grade` /
  `premiumCents`, diffing cash, inventory and standing.
- Observed ledger delta: **not re-probed**. No runtime numbers are claimed.

## Verdict

**Partial - core grade settlement works.** The four florist haircuts are present in the
canonical table (the prompt's suspected seam is stale), the grade is stamped on the lot and
read back at sale, caller `grade`/price marks are echoed as ignored, the lot-value cap and
cash posting are real. Remaining defects are one latent downgrade inversion, one dead
label helper, one forked grade authority and the missing standing interaction on the
florist contract path. Severity counts: High 0 / Medium 4 / Low 3.

## Index

| Stage | Document | Verdict |
| --- | --- | --- |
| 1 Orientation | [stage-1-orientation.md](stage-1-orientation.md) | works |
| 2 Grade truth from lot | [stage-2-grade-truth.md](stage-2-grade-truth.md) | works |
| 3 Published haircut table | [stage-3-haircut-table.md](stage-3-haircut-table.md) | works (all four keys present) |
| 4 Standing interaction | [stage-4-standing.md](stage-4-standing.md) | advisory-only (direct channel only) |
| 5 No regrading by caller | [stage-5-no-regrading.md](stage-5-no-regrading.md) | works |
| 6 Lot value cap | [stage-6-lot-value-cap.md](stage-6-lot-value-cap.md) | works |
| 7 Tool and catalog wiring | [stage-7-wiring.md](stage-7-wiring.md) | works |
| 8 Settlement and evidence | [stage-8-settlement.md](stage-8-settlement.md) | works with caveats (not re-probed) |

Also: [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
