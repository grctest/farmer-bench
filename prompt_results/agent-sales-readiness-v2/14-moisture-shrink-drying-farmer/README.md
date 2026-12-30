# Prompt: The moisture-shrink-drying farmer

Runtime + source audit for `prompts/sales-prompts/14-moisture-shrink-drying-farmer.md`, executed on 2026-12-28 against the current tree with fixed seed `--seed 1`.

## Overall verdict

**Partially working — wet-grain settlement is real and lands in cash/NAV, but the published moisture-discount and drydown helpers are advisory-only and the pre-sale orientation is misleading.**

- **Works:** harvest moisture is modeled from field weather and stored on the lot; `estimateDrying`, `dry_batch`, `grainGradeAfterDrying`, `estimateHarvestMoisture`, `elevatorScaleShrink` and `elevatorDryingFeeCents` all have live callers; `settle_elevator` and `sell_spot` deduct scale shrink and drying fees from real cash; the settlement ticket reconciles to posted cash; drying mutates quantity, moisture, grade and value; the `--seed 1` `grade_moisture_settlement` scenario completes with a balanced ledger.
- **Broken / misleading:** `moistureDiscountCents` is never charged by any settlement path and `drydownMoisture` is called only with zero days; `get_observation` drops the harvested grain lot behind a four-id sales slice; `get_elevator_matrix` advertises a wet settlement **82,337c–83,877c higher** than `settle_elevator` actually pays (probe: 430,000/439,000 vs 347,663/355,123); `settle_elevator`'s ticket omits the `moisture_shrink` line although the bushels are shrunken; `grainGradeAfterDrying` fails to pass the safe-moisture band for corn, so dried corn lands on US No. 2 rather than US No. 1; and the observation's default 13% drying target is value-destroying while 15% is profitable.
- **Blocker:** a full 1,460-phase fixed-seed 365-day dispatcher season was not completed — one `end_phase` call measured 5,998 ms (~2.4 h per year) — so the year-long evidence is targeted settlement/NAV probes plus the existing one-day `grade_moisture_settlement` scenario.

## Report contents

- [01-orientation.md](01-orientation.md)
- [02-harvest-moisture.md](02-harvest-moisture.md)
- [03-published-discount-helpers.md](03-published-discount-helpers.md)
- [04-drying-decision.md](04-drying-decision.md)
- [05-shrink-and-fees.md](05-shrink-and-fees.md)
- [06-ticket-reconciliation.md](06-ticket-reconciliation.md)
- [07-dry-versus-wet-choice.md](07-dry-versus-wet-choice.md)
- [08-settlement-and-evidence.md](08-settlement-and-evidence.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)

## Evidence classes

- `source-verified` — file/symbol existence and live-caller trace in the current tree.
- `runtime-probed` — fixed-seed `--seed 1` engine/dispatcher probes recorded in [verification.md](verification.md).

No `src/`, test, catalog, config or `lat.md/` files were modified. The `prior/` and `probes/` paths were left untouched.
