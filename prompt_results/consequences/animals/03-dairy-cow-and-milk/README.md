# Consequence audit - dairy cow and milk (`dairy_cow`)

Source-first audit of the dairy consequence chain: missed milking, mastitis and high SCC,
udder neglect, milk-cooling and cold-chain failure, milk held too long, spoiled or tainted
milk, dirty bulk tank, dry-off/lactation neglect, herd spread, processor refusal, discarded
milk, replacement cost and persistent records.

All findings are **source-verified** against the current tree unless labelled otherwise.
No runtime was re-probed in this audit.

## Scope

- Enterprise: catalog species `dairy_cow` - `6-40` head, housing `freestall/parlor + bulk tank`,
  `22 kg` feed / `80 L` water per head-day, `25` nominal product units per head, products
  `milk`, `beef-calf`, `cull-cow`, `manure`, purchase `200000` cents per head
  (`src/farmbench/catalog/data/animals/animals.json`, committed-artifact).
- Manure anchors `facility_dairy_freestall_medium` (300 head) and `facility_dairy_freestall_large`
  (600 head) in the same catalog file; `water_system`, the milking parlor and the bulk tank are
  coupling structures/machines.
- Shared systems (sale gate, food safety, ledger, NAV, observation, labour) are audited only as
  coupling paths.

## Run identity

| Field | Value |
|---|---|
| Seed | `1`; repeats `2` and `3` are specified but **not executed** (no runtime authorization) |
| Ruleset | `standard` per prompt default. Source note: `src/farmbench/engine/run-config.ts#resolveRunConfig` resolves `realism_v1`, and detail resolves `individual` |
| Opening scenario | Canonical opening; `LIVESTOCK` contains only layer `H-001`, so a dairy herd has to be bought with `buy_livestock` and its generated `herd.id` read from returned state (`src/farmbench/engine/scenario.ts#LIVESTOCK`) |
| Observability / detail | `full` / `herd`; individual detail adds per-cow rows via `dairyPerCow` / `advanceDairyCows` |
| Perturbation / difficulty / stance | `baseline` / `standard` / `pragmatist` |
| Horizon | 365 days; 730 days for SCC/dry-off/hold carry-over; `realism_v1` only where its extra seams matter |

No runtime probe was authorized, so no seed, hash, tank temperature, SCC value or cash figure
below is claimed as observed.

## Evidence classes

- **source-verified** - read in the current `src/farmbench/**` tree.
- **committed-artifact** - catalog JSON, `lat.md/` design text, root `README.md` / `CHANGELOG.md`.
- **runtime-probed** - none in this audit.
- **historical** - a prior `prompt_results/` report, used only as a lead.

A helper, constant, notice or projection is never counted as a consequence without a live caller.
A projected yield or advisory notice is not a milk-lot settlement.

## Overall verdict

**Partially functional.**

- **Technical support: partial.** The core dairy chain is implemented and state-derived:
  lactation and yield (`dairy-operations.ts#dailyMilkKg`, `#lactationCurveFraction`),
  missed-milking and mastitis pressure (`#missedMilkingFactor`, `#mastitisRiskFromMissedMilking`,
  `#mastitisRiskFromBedding`), SCC/component pricing (`#milkSccDiscountFactor`,
  `#deriveMilkComponents`, `#milkComponentPricing`), tank physics (`#nextTankTempC`,
  `#dairyTankTick`, `#tankDumpShare`, `#headWeightedTankTempC`, `#bulkTankObservation`), the
  HPAI milk hold (`livestock-reportable.ts#applyDairyHpaiMilkHold`, `#milkHoldStatus`), the
  Night dump loss (`livestock-tick.ts#advanceHerdForTick`), and one sale/settlement path
  (`registry-livestock-sales.ts#sellLivestockProduct`). The gaps are in the seams: gated milk
  is retained instead of destroyed or lot-stamped, the SCC diagnostic is not state-correlated,
  spoilage is not lot-age based, and several paid actions are not once-guarded.
- **Economic support: partial, not runtime-verified.** Source-derived unit arithmetic shows a
  positive milk gross margin per cow at the catalog `42` cents/lb, but the milking parlor is
  `9000000` cents new (`4500000` used, `200000`/month lease) against a `200000`-cent cow,
  so capital payback dominates a 365-day horizon. See `gate-10-repeatable-and-economical.md`.

## Gate verdicts

| Gate | Verdict |
|---|---|
| 1. Triggerable and reachable | PASS (with tank-hygiene and lot-hold gaps) |
| 2. Immediate and stateful | PASS |
| 3. Progressive and bounded | PASS (bounded; no cross-day missed-session compounding) |
| 4. Propagating | PARTIAL |
| 5. Persistent | PASS |
| 6. Observable and actionable | PARTIAL |
| 7. Recoverable at real cost | PARTIAL |
| 8. Valued and refused correctly | PARTIAL |
| 9. Settled and durable | PASS |
| 10. Repeatable and economical | NOT VERIFIED |

## Coverage caveats

- No runtime evidence: seeded SCC, tank temperatures, dump shares, cash and NAV are not claimed.
- The bulk-tank capacity gate is optional: `collect` enforces it only when a delivered tank exists
  or is bound (`registry-livestock.ts#collectLivestock`), and the Night per-head cap applies only
  when `tankCapacityL` is supplied (`livestock-tick.ts#finalizeHerdTick`).
- No dirty-tank, tank-wear, or milk-lot hold state exists beyond the shared `lotHoldUntilTick`
  field that honey uses and milk never sets.
- Prior dairy reports in this folder are historical leads only.
