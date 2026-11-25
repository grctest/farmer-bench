# Stage 2 — Acquisition

## Intent

`lat.md/livestock.md#Herds`, `lat.md/livestock-systems.md#Housing and grazing`, `lat.md/crops.md#Forage enterprise`, `lat.md/machinery-labor.md#Inputs and upkeep`, and `prompts/02-cow-farmer.md` §3.2 require cattle purchase, purchased feed/additives/bedding, forage/pasture setup, and real housing capacity.

## Surface trace

| Surface | Exposed | Reachable | Functional | Agent can discover/execute? |
|---|---|---|---|---|
| `buy_livestock` | Yes | Yes | Partial | Yes for head/species/adult/bred; no lactating, sex, or production-class argument |
| `order_input` | Yes | Yes | Yes | Yes; next-morning delivery and bulk pricing work |
| `mix_tmr` | Yes | Yes | Partial | Yes, but component roles and duplicate-lot totals are not validated |
| `manage_forage` | Yes | Yes | Partial | Work orders settle; bare fields are eligible and inventory value is unbacked |
| `manage_pasture` | Yes | Yes | Partial | Assign/status/cut work; cut has no cost/ledger backing |
| `assign_pasture` | Yes | Yes | Partial | Duplicate assignment path bypasses crop/fence checks |
| `create_housing` / `move_herd` | Yes | Yes | Partial | Capacity gates work; housing creation is free and not a scored structure |
| `buy_machine` / `buy_automation` | Yes | Yes | Yes | Used parlor is immediate; new parlor has lead time; robotic milker requires 40 head |

## What works

- Adult cattle purchase is invariant-safe. `purchaseBirthDate` clamps pre-run births (`src/farmbench/engine/livestock-cohorts.ts:832`), and `buyLivestock` writes ledger, herd, movement and genetics state (`src/farmbench/tools/livestock/registry-livestock-sales.ts:1034`). The v3/v4 adult-buy crash is fixed.
- Species caps and optional housing capacity are checked before purchase (`src/farmbench/tools/livestock/registry-livestock-sales.ts:1076`). New herds receive three days of feed/water reserve (`src/farmbench/tools/livestock/registry-livestock-sales.ts:974`).
- `order_input` uses catalog/live-state pricing, next-morning delivery, stock caps and bulk discounts (`src/farmbench/tools/registry/inputs.ts:33`; `src/farmbench/engine/input-market.ts`). Runtime orders for grain, soy meal, hay, mineral and bedding all delivered on day 2.
- `buy_machine` honors lead time and used-market immediacy (`src/farmbench/tools/registry/machinery.ts:309`). The seed-1 dairy probe's used milking parlor was immediately usable.
- `move_herd` enforces nominal/failed-barn capacity and fence gates (`src/farmbench/tools/registry/housing.ts:220`).

## Broken or missing now

1. **H1 — there is no way to buy a lactating dairy cow.** The new-herd object has no `lactationDay`, `scc`, `mastitis`, or milk inventory (`src/farmbench/tools/livestock/registry-livestock-sales.ts:1208`). A day-1 purchase is an open mature cow; breeding then calving takes 283 nights, leaving about 81 days of lactation in the 365-day attempt. Buying `bred:true` with large `daysBred` can calf early and is a workaround, but it is not a validated lactating-production class.
2. **H2 — purchase has no sex/class and merges all same-species head into one herd.** `existingIndex` always reuses the first herd (`src/farmbench/tools/livestock/registry-livestock-sales.ts:1151`). The agent cannot buy a separate bull, calf cohort, or replacement group through the public tool.
3. **H10 — forage and pasture create inventory without production cost or a balanced inventory posting.** `baleForage` adds a hay lot and value directly (`src/farmbench/engine/forage.ts:401`, `src/farmbench/engine/forage.ts:485`); `manage_pasture cut` does the same (`src/farmbench/tools/registry/field-work.ts:1056`). Neither posts labor, machinery, fuel, or an inventory offset.
4. **H10 — `manage_forage` accepts a bare field as a valid stand.** `standCanBeCut(undefined)` returns true (`src/farmbench/engine/forage.ts:54`), so `mow_forage` can mint a windrow on unplanted ground. Bale quantity is fixed by requested acres and the forage profile, not by an existing crop or measured standing biomass (`src/farmbench/engine/forage.ts:438`).
5. **M9 — `assign_pasture` is a second, weaker assignment path.** Unlike `manage_pasture assign`, it permits zero acres and does not reject an existing crop or failed fence/gate (`src/farmbench/tools/registry/housing.ts:622`; compare `src/farmbench/tools/registry/field-work.ts:1008`).
6. **M9 — housing capital is absent.** `invokeCreateHousing` appends a `housings` record only (`src/farmbench/tools/registry/housing.ts:121`); it posts no cash, creates no structure, and contributes no NAV/upkeep. Welfare can be improved with free capacity.
7. **H8 — `mix_tmr` validates each component against the original lot independently, then sums duplicate lot IDs.** A caller can name the same lot as grain and protein, pass each quantity below the lot total, and withdraw more than exists (`src/farmbench/tools/registry/inputs.ts:463`, `src/farmbench/tools/registry/inputs.ts:517`). It also does not require the advertised protein/mineral roles.

## Exact fixes

- Extend `buyLivestock` and its schema with validated production class/sex/lactation inputs, e.g. `productionClass: lactating_dairy|dry_dairy|beef_cow|calf|feedlot`, `sex`, `lactationDay`, `scc`, and `breeding`; price/validate each class from catalog data.
- Add explicit herd/cohort creation or splitting rather than silently merging every same-species purchase.
- Route forage/pasture cuts through costed work orders and post balanced inventory/expense entries. Require a real eligible stand or measured `forageKgHa`; remove the bare-field allowance.
- Make `assign_pasture` delegate to the same validated assignment function as `manage_pasture assign`.
- Give housing a catalog profile, capital posting, condition/upkeep and NAV-bearing structure, or explicitly document it as a free abstract capacity seam.
- In `mix_tmr`, aggregate `takeByLot` before validating totals; require distinct grain/protein/mineral roles and reject duplicate role assignment.

## Verdict

**Partial.** Acquisition is reachable and crash-safe, and paid inputs work. It is not economically or biologically complete: no lactating dairy class, no separate breeding/cohort groups, and several free-production paths bypass the intended input/capital economy.
