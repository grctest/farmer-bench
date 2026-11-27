# Output-feeds-enterprise farmer — readiness audit index

Scope: one narrow systems lens — **is one enterprise's output minted once, consumed once and settled through the public tool surface across a 365-day season?** The persona runs a harvest lot through value-added processing, specialty post-harvest and diversified enterprises (digestate, field-to-energy), then sells the processed output and tries to re-sell/re-process the source, reconciling inventory and cash. It does not audit broad profitability, livestock breeding, succession/home life, or unrelated marketing channels except where cross-enterprise output flow changes them. Every documented guarantee was treated as suspect until a live caller and an observable effect were traced.

## Probe setup

All observed results came from actually running the repository through its public tool surface with the working Bun at `/workspace/.tools` (default `bun` is broken). `FARMBENCH_DATA_DIR=/tmp/opencode/probe-interaction-09` was used for every probe. No live model provider was invoked. Probe scripts live in `/tmp/opencode/probe-interaction-09/` (never in `src/`). Other processes concurrently edited `src/` during this run: `diversified-enterprises.ts`, `diversification.ts` and `storage-logistics.ts` changed mtime between 13:59 and 14:07 UTC while probes ran 13:52–14:09. The affected functions were re-read afterwards; their bodies were unchanged (only line numbers shifted, e.g. `consumeInventoryQuantity` 204→304), so citations use the current line numbers. No `src/`, `tests/` or `lat.md/` file was modified.

| Probe | Command actually run | Observed result |
|---|---|---|
| Environment verify | `export PATH="/workspace/.tools:$PATH"; bun run farmbench smoke --seed 1` | `smoke_completed`, 4 phases advanced, final clock day 2 morning |
| Fixed-seed no-op year | `bun run farmbench run --seed 1` | 1460 steps, `finalHash 5be0f980…`, `navCents 20052656` |
| Orientation | `bun /tmp/.../probe-orientation.ts` | `get_observation`/`get_inventory` OK; 410 tools; 12 watched tools all declared and provider-visible; observation keys have no `inventory`/`valueAdded`; 8 opportunities, none processing/enterprise |
| Value-added loop | `bun /tmp/.../probe-loop.ts` (`valueAdded`) | cheese line built; 100 kg milk → 11 kg `processed_cheese`; source qty 0; reprocess `INVALID_QUANTITY`; sale +93,500c; 2nd sale and source sale `INSUFFICIENT_INVENTORY`; two zero-quantity lots |
| Specialty post-harvest | `bun /tmp/.../probe-loop.ts` (`specialty`) | wash/pack line built; 500 kg potato → 485 kg grade A; source qty 0; zero-qty `LOT-CROP-1`; graded value +28,920c with only a -12,500c cash posting |
| Diversified sinks | `bun /tmp/.../probe-loop2.ts` (`energyAndDigestate`) | digester built; `apply_digestate` twice → soil N 95→97→99 with no ledger posting; `convert_field_to_energy` OK then `ALREADY_CONVERTED`; energy settlement 48,000c then `ALREADY_SETTLED` |
| Inventory primitive | `bun /tmp/.../probe-loop.ts` (`inventoryConsumption`) | full consume leaves qty 0 / value 0; over-draw and unknown lot throw `RangeError` |
| Value valuation | `bun /tmp/.../probe-valuation.ts` | 42,000c raw → 93,500c output (**+51,500c** phantom inventory value); 500,000c raw → 93,500c (**-406,500c**); ledger postings balanced in all cases |
| Full-year evidence | `bun /tmp/.../probe-loop.ts` (`yearEvidence`) | 1460 ticks; exactly 3 cheese-named postings; zero-qty lots persist; one spoiled batch; no repeat sale |
| Discovery tool | `bun -e 'invokeTool(session,"get_profit_levers")'` | 37 levers; includes `build_processing_line`, `build_postharvest_line`, `convert_field_to_energy`, `build_digester` |

## Stage documents

1. [Orientation](01-orientation.md) — what the agent can see about source lots, processed outputs and enabling tools before transforming inventory.
2. [Value-added processing](02-value-added-processing.md) — `processValueAddedBatch`, one input → one output, consumption once, sale settlement.
3. [Specialty post-harvest](03-specialty-post-harvest.md) — `processHarvestLot`, graded-lot mint and source clearing.
4. [Diversified sinks](04-diversified-sinks.md) — `applyDigestate` and `convertFieldToEnergy`, consumption and once-only effects.
5. [Inventory consumption](05-inventory-consumption.md) — `consumeInventoryQuantity`, real balance decrement and over-consumption rejection.
6. [No-double-mint](06-no-double-mint.md) — reprocessing and re-selling the source or output.
7. [Zero-quantity residue](07-zero-quantity-residue.md) — phantom zero-qty lots and the doc contradiction about them.
8. [Evidence and settlement](08-evidence-and-settlement.md) — seed-1 365-day observable evidence, postings and NAV.

## Ranked findings

See [findings-and-fixes.md](findings-and-fixes.md). Top three:

1. **Critical** — `processValueAddedBatch` books the finished lot at the register price, ignoring the consumed source's value: 42,000c of milk becomes a 93,500c lot, minting 51,500c of NAV with no ledger posting; `processHarvestLot` adds an unposted premium the same way.
2. **High** — `consumeInventoryQuantity` / `sellSpotLot` / `processHarvestLot` leave a zero-quantity lot behind on full consumption, so every processed and sold lot becomes a phantom inventory row (confirmed by `--seed 1` probes and codified in a unit test).
3. **High** — `applyDigestate` has no once-per-period guard and consumes no output: two calls in one phase raise field N 95→97→99 for free, and its `lastDigestateDay` fields are write-only.

## Documentation grounding

Design intent read: the non-test `lat.md/*.md` set plus root `README.md`, with full reads of the docs most relevant to this lens and a heading sweep of the rest. Primary anchors: `lat.md/crop-operations.md#Value-added processing` (finished-good register, `sell_direct`/`sell_product` acceptance), `lat.md/crop-operations.md#Specialty post-harvest and protected cultivation` (the acknowledged zero-quantity gap), `lat.md/enterprise-economics.md#Diversified enterprises` (energy/digester once-per-year settlement), `lat.md/crop-operations.md#Hauling and storage` and `lat.md/state-seams.md#Field and records` (inventory/storage seams), `lat.md/invariants.md#Invariant hub` (non-negative lot sweep), `lat.md/tools.md#Observations` and `lat.md/tool-domains.md#Schema fallbacks` (what the agent sees and can send), `lat.md/scoring.md#NAV and outcomes` (lot value reaches NAV), `lat.md/design-decisions.md#Gameability resistance` ("remove free wins"), `lat.md/agent-readiness.md#Post-v2 remediation pass (current implemented state)` (the contradicting "closed" claim).
