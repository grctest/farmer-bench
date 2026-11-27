# Stage 2: Split

Does `patronageSplitCents` with `PATRONAGE_CASH_PCT` pay exactly half cash and half equity?

## Design intent

lat.md/community-welfare#Cooperatives: PATRONAGE_CASH_PCT pays half; lat.md/marketing-channels: split is cash taxable now, equity retired later.

## Source-verified evidence

- `PATRONAGE_CASH_PCT = 0.5` (`src/farmbench/engine/coop.ts:14`); `patronageSplitCents` (`:70-86`) rounds cash = total*0.5 and equity = total - cash.
- Live callers: `patronageNight` (`src/farmbench/engine/finance/transfers-night.ts:14,67`) and `deliver_to_coop` (`src/farmbench/tools/registry/community.ts:34,593`), both passing the published constant, not a caller rate.
- `coopPatronageCents` (`src/farmbench/engine/coop-system.ts:45-50`) prices bushels at the single `COOP_PATRONAGE_CENTS_PER_BU` (coop.ts:23); callers cannot set a private rate.

## Verdict

WORKS — the split is real, shared by both posting paths, and uses the published 50%.

No stage-specific defect found; see `findings-and-fixes.md` for cross-cutting gaps.

---

Back to [README](README.md) · [Findings and fixes](findings-and-fixes.md)
