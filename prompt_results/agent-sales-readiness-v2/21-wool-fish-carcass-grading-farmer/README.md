# Prompt: The wool-fish-carcass-grading farmer

Runtime + source audit for `prompts/sales-prompts/21-wool-fish-carcass-grading-farmer.md`, executed on 2026-12-29 against the current tree with fixed seed `--seed 1`.

## Implementation status (2026-12-30)

**Implemented and verified for F-01, F-02, F-03, F-05, F-06, F-07, F-08, F-09, F-10, F-11, F-12 and F-13. One finding remains blocked by compute, not by code: the full fixed-seed 365-day dispatcher season (F-04).**

- Every animal-product sale screen now quotes the authority the sale handler pays: wool/carcass lots via the livestock catalog base × `gradeMultiplier`, fish via `fishProvisionalPrice()` × `FISH_GRADE_MULTIPLIER`, with `enablingTool: 'sell_product'` or `'sell_fish'` (F-01).
- Graded animal lots rank ahead of opening bulk inputs, the sales slice stays within its floor, and a 5+ lot inventory no longer drops the whole slice (F-02).
- `sell_product { product: 'fish' }` redirects to its sole lawful outlet `sell_fish`; aquaculture is discoverable from `get_enterprise_status` and `get_fish_pond_status` (F-03).
- `send_to_processing` sheep settles on the shared lamb carcass basis at the published 50% dressing share (F-05); `WOOL_CENTS_PER_LB` is derived from the catalog row and a run bundle that drifts is refused at boot (F-06); `get_fish_pond_status` publishes the grade, health thresholds and the fish-loop readiness block (F-07, F-13).
- The unreachable processor weight dock is removed (accept/reject-only, F-08); the sheep observation readout reports the actual unsold clip lot (F-09); the weigh prerequisite names the real `manage_herd_work` schedule action (F-10); `sell_fish` rejects caller price arguments (F-11); the fish grade-C documentation matches the saleable discount (F-12).
- **Blocked (F-04):** a full 365-day fixed-seed season was not run. A fresh fixed-seed 4-tick (one-day) timing probe measured **19,601 ms** with the spatial grid off (year estimate ≈ 7,154,191 ms ≈ 2 h), so a full-season sweep is outside this environment's bounded-run budget. Settlement evidence remains the fixed-seed dispatcher probes around each sale boundary (cash, ledger, receivable, processor standing).

The original audit evidence below is preserved verbatim.

## Original audit verdict (2026-12-29, pre-fix)

**Partially works — grade and dressing yield reach cash in the engine, but the public discovery surface and one carcass outlet are broken, and a full 365-day season was not completed.**

- **Working value chain:** `WOOL_CENTS_PER_LB`, `fishGrade`, `GRADE_MULTIPLIERS`/`gradeMultiplier`, `MEAT_DRESSING_SHARE`/`dressingShareFor` and `processorDeliveryAcceptance` all have live callers and real cash effects. Seed-1 probes settled wool A/B/C at 11,741 / 10,598 / 8,416c per 100 lb; fish A/B/C at 55,000 / 50,000 / 42,500c per 100 lb; lamb at 331 lb and 551 lb for 60/100 kg live weight; pork at 816 lb for 5 × 100 kg head.
- **Blockers for an agent:** the shared `saleableLots` observation quotes wool/fish at `basePriceCentsPerUnit: 0`, `netQuoteCentsPerUnit: 1`, and `enablingTool: 'sell_spot'`; the opening 4-lot inventory cap hides animal lots; `fish` is not a catalog product, so `sell_product` returns `NOT_FOUND`; the `sales` slice can be pruned entirely by the 900-char budget; and the fish loop needs owned land, 400k/acre capital, an in-season day and a machine-bound active harvest work order.
- **Inconsistencies:** `send_to_processing` pays sheep at a flat 20,000c/head cull value instead of the published 50% dressing share and catalog lamb price; `WOOL_KG_PER_HEAD` and `KG_PER_LB` have no callers; `WOOL_CENTS_PER_LB` duplicates the catalog wool price; `get_fish_pond_status` omits the fish grade; the `run_weigh_session` enabling-tool text names a non-existent action.
- **Season blocker:** a single fixed-seed day measured 31.7 s (4 ticks); a bare 1,460-tick year is ~3.2 hours, so the full 365-day dispatcher season was not run. Settlement evidence comes from fixed-seed dispatcher probes around each sale boundary.

## Evidence summary

| Check | Result |
|---|---|
| Source symbol anchors | all resolved; live callers traced |
| Wool grade → price | works; A/B/C cash gap real (11,741 / 10,598 / 8,416c per 100 lb) |
| Fish grade → price | works; A/B/C cash gap real (55,000 / 50,000 / 42,500c per 100 lb) |
| Dressing yield | works in `process_livestock` (331 vs 551 lb lamb; 816 lb pork) |
| Processor acceptance | real gate; recovery/weight/withdrawal/sickness refuse; welfare and transport move price |
| Observation | broken for livestock lots (0/1c quote, `sell_spot` hint, 4-lot cap, budget pruning) |
| Catalog | `fish` not present; `sell_product` rejects it |
| 365-day fixed-seed season | not completed (measured ~3.2 h) |

## Report contents

- [01-orientation.md](01-orientation.md) — pre-sale observation of wool, fish and carcass lots.
- [02-product-existence.md](02-product-existence.md) — catalog presence and public sale routes.
- [03-wool-price.md](03-wool-price.md) — `WOOL_CENTS_PER_LB` callers and settlement.
- [04-fish-grade.md](04-fish-grade.md) — `fishGrade` callers, price and acceptance.
- [05-grade-multipliers.md](05-grade-multipliers.md) — `GRADE_MULTIPLIERS`/`gradeMultiplier` consumers.
- [06-processor-acceptance.md](06-processor-acceptance.md) — `processorDeliveryAcceptance` on a sale path.
- [07-dressing-yield.md](07-dressing-yield.md) — dressing-share conversion and price gap.
- [08-settlement-and-evidence.md](08-settlement-and-evidence.md) — cash, ledger, receivable, NAV and season evidence.
- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings with file/symbol fixes.
- [verification.md](verification.md) — anchors, live callers, probe transcripts and timing.

## Design docs read

- [`lat.md/livestock.md`](../../../lat.md/livestock.md) — herd, wool and fish enterprise surface.
- [`lat.md/livestock-systems.md`](../../../lat.md/livestock-systems.md) — shearing, aquaculture, processor delivery and sale gates.
- [`lat.md/enterprise-economics.md`](../../../lat.md/enterprise-economics.md) — grade-adjusted settlement paths.
- [`lat.md/catalog-domains.md`](../../../lat.md/catalog-domains.md) — catalog product, price and provisional-register authority.
- [`lat.md/marketing-channels.md`](../../../lat.md/marketing-channels.md) — fish price authority.
- [`README.md`](../../../README.md) — run/scoring model.

## Evidence classes

- `source-verified` — file/symbol existence and live-caller trace (see [verification.md](verification.md)).
- `runtime-probed` — fixed-seed `--seed 1` dispatcher probes executed on 2026-12-29 (transcripts summarised in [verification.md](verification.md)).

No `src/`, test, catalog, config or `lat.md/` files were modified.
