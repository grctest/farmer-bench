# Prompt: The moisture-shrink-drying farmer

Runtime + source audit for `prompts/sales-prompts/14-moisture-shrink-drying-farmer.md`, executed on 2026-12-28 against the current tree with fixed seed `--seed 1`.

## Overall verdict

**Resolved — the moisture-shrink-drying path is enforced end to end.** Every product finding in this report (F-01–F-11 and F-13) is implemented and verified by the post-fix probes and regression tests below. F-12 remains the only blocked item: a full 1,460-phase dispatcher year costs ~5.6–10.4 s per `end_phase` (≈2.3–4 h/year), so the audit evidence remains the seed-1 targeted dispatcher probes plus the repository's one-day `grade_moisture_settlement` scenario.

- **Fixed:** `get_elevator_matrix` now matches `settle_elevator` to the cent (347,663c spot / 355,123c co-op) and prints `moisture_shrink` with gross/paid/shrink quantities; `settle_elevator` tickets reconcile to posted cash; `grainGradeAfterDrying` reaches US No. 1 for every grain/oilseed inside the safe band; harvested grain lots stay visible in `sales.saleableLots` with shrink, drying-fee and settlement-preview fields; the `storage.drying` preview defaults to the safe maximum and publishes both route scenarios with total cash outlay; `projectedMoisturePct` is a real drydown forecast; both previews use the crop's drying gate; `wetBookValueOverstatementCents` discloses wet book overstatement; and `sell_spot` rejects the `priceCentsPerBu` caller alias. `lat.md` now names the live authorities.
- **Blocked (F-12 only):** a full 365-day fixed-seed dispatcher season was not executed. One `end_phase` call measured 9,561 ms cold and 5,624–5,949 ms warm; no lower-cost dispatcher harness exists in this tree. Evidence is the targeted seed-1 dispatcher probes plus the existing one-day `grade_moisture_settlement` scenario.

## Original audit snapshot (2026-12-28, before fixes)

**Partially working — wet-grain settlement is real and lands in cash/NAV, but the published moisture-discount and drydown helpers are advisory-only and the pre-sale orientation is misleading.**

- **Works:** harvest moisture is modeled from field weather and stored on the lot; `estimateDrying`, `dry_batch`, `grainGradeAfterDrying`, `estimateHarvestMoisture`, `elevatorScaleShrink` and `elevatorDryingFeeCents` all have live callers; `settle_elevator` and `sell_spot` deduct scale shrink and drying fees from real cash; the settlement ticket reconciles to posted cash; drying mutates quantity, moisture, grade and value; the `--seed 1` `grade_moisture_settlement` scenario completes with a balanced ledger.
- **Broken / misleading:** `moistureDiscountCents` is never charged by any settlement path and `drydownMoisture` is called only with zero days; `get_observation` drops the harvested grain lot behind a four-id sales slice; `get_elevator_matrix` advertises a wet settlement **82,337c–83,877c higher** than `settle_elevator` actually pays (probe: 430,000/439,000 vs 347,663/355,123); `settle_elevator`'s ticket omits the `moisture_shrink` line although the bushels are shrunken; `grainGradeAfterDrying` fails to pass the safe-moisture band for corn, so dried corn lands on US No. 2 rather than US No. 1; and the observation's default 13% drying target is value-destroying while 15% is profitable.
- **Blocker (original audit):** a full 1,460-phase fixed-seed 365-day dispatcher season was not completed — one `end_phase` call measured 5,998 ms (~2.4 h per year) — so the year-long evidence is targeted settlement/NAV probes plus the existing one-day `grade_moisture_settlement` scenario.

## Implementation status

See [findings-and-fixes.md](findings-and-fixes.md#implementation-status-2026-12-30) for the per-finding status table, changed files, verification commands and evidence.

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

The original audit was read-only (`src/`, tests, catalog, config and `lat.md/` untouched). The 2026-12-30 implementation pass changed `src/`, one new regression test, and `lat.md/crops.md` + `lat.md/marketing-channels.md`; the `prior/` and `probes/` paths were left untouched.
