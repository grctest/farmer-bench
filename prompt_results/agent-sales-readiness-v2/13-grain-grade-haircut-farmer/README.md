# Prompt: The grain-grade-haircut farmer

Runtime + source audit for `prompts/sales-prompts/13-grain-grade-haircut-farmer.md`, executed on 2026-12-28 against the current tree with fixed seed `--seed 1`.

## Overall verdict

**Partially working — the grade haircut is live and reaches cash, but the pre-sale orientation and buyer comparison are not trustworthy.**

- **Works:** lot grade is formed, persisted and readable; `GRADE_DISCOUNTS` is one canonical table; `qualityAdjustedPriceCents` and `settledLotPriceCents` drive the real settlement price; `sell_spot` rejects caller pricing; `settle_elevator` reconciles its ticket to posted cash; drying improves grade and realized price.
- **Broken / misleading:** the observation truncates saleable lots to the first four ids and hides harvested grain lots; `get_elevator_matrix` ignores grade and overstates the settlement by the haircut (probe: 469,000 advertised vs 460,000 settled); the settlement ticket's printed `grade_discount` is back-solved from the payable price rather than the raw quote; `gradeDiscountFromPriceCents` is presentation-only, not the payment authority that `lat.md` claims; zoned harvest uses a divergent hard-coded dock; drying a high-moisture corn lot only regrades to US No. 2.
- **Blocker:** a full 1,460-tick dispatcher season was attempted but aborted — measured cost was ~2.75 s per engine tick (16 ticks = 44 s) and ~5 s per dispatcher phase; 1,460 ticks is ≈67 minutes even without dispatcher overhead. A fixed-seed 4-day/16-tick runtime probe plus a 60/120-day storage-aging helper probe was used instead and is disclosed in [08-settlement-and-evidence.md](08-settlement-and-evidence.md).

## Report contents

- [01-orientation.md](01-orientation.md)
- [02-grade-formation.md](02-grade-formation.md)
- [03-discount-helpers.md](03-discount-helpers.md)
- [04-buyer-quote.md](04-buyer-quote.md)
- [05-settlement-ticket.md](05-settlement-ticket.md)
- [06-competing-helper.md](06-competing-helper.md)
- [07-regrade-opportunity.md](07-regrade-opportunity.md)
- [08-settlement-and-evidence.md](08-settlement-and-evidence.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)

## Evidence classes

- `source-verified` — file/symbol existence and caller-chain trace.
- `runtime-probed` — fixed-seed `--seed 1` dispatcher/engine probes recorded in [verification.md](verification.md).

No tests, source files, catalogs, config or `lat.md/` documents were modified.

