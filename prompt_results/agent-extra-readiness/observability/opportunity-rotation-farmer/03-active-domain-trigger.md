# 03 — Active-domain trigger

**Question:** do newly active domains generate new opportunities as the pivot season progresses?

**Outcome:** **Yes for domains whose lever has high relevance (apiary → `bees`); not reliably for 25-relevance entries (aquaculture → `pond`, custom work, risk, land enterprise).** The trigger is real state presence, not a time schedule, and one new active domain on seed 1 (`apiary`) is reachable through an actual public tool.

## Contract (documented)

- `lat.md/state-model.md#Active domains` — "Optional enterprises activate from state presence, not from configuration flags": `livestock` on a non-empty herd, `apiary`/`bees` on colonies, `machinery` on the machine list, `storage` on structures, `manure` on a filed MMP, `aquaculture` on pond count.
- `lat.md/tools.md#Observations` — "so newly active domains rotate into view".
- `lat.md/simulation.md#Phase clock` — actions advance the clock only via the four-phase clock/phase-advance tools; state changes drive the next observation.

## Source trace (with live callers)

- `activeDomains` — `src/farmbench/engine/active-domains.ts:11`; pushes `'apiary','bees'` when `state.apiary.length > 0` and `'aquaculture'` when `state.extendedSystems.aquaculture.ponds.length > 0`. Emitted in the observation at `src/farmbench/engine/observe.ts:6029`.
- `opportunityRelevance` — `src/farmbench/engine/profit-opportunities.ts:760` re-derives its own state predicates instead of reading `activeDomains`:
  - `bees`: `state.apiary.length > 0 ? 35 : 0`
  - `pond`: `pondCount > 0 ? 25 : 0`
  - `agritourism`/`energy`/`digester`: `extended.diversified !== undefined ? 25 : 0`
  - `custom_work`/`custom_capacity`: `extended.ancillary !== undefined ? 25 : 0`
  - `risk_*`: policies or non-crop application ? 25 : 0
  - `land_enterprise`: enrollments > 0 ? 25 : 0
- The observation `domains` array comes from `activeDomains` (`observe.ts:6029`), **not** from the relevance predicate. The `aquaculture` domain and the `pond` lever therefore use different gating.

## Observed evidence (`seed 1`)

1. **Public-tool activation that works — apiary.**
   - Baseline day 1 domains: `farm, livestock, machinery, storage`.
   - `manage_bees { action: 'establish' }` → `OK` (colony `B-001`).
   - Domains: `farm, livestock, apiary, bees, machinery, storage`.
   - Observation slice: `sell_cull, bees, poultry, crop, livestock_processing, herd, health, bootstrap_herd` — `bees` enters at slot 2 (relevance 35).
2. **Public-tool activation that works — ancillary income.**
   - `record_ancillary_income { offFarmHours: 10, wageCentsPerHour: 2000 }` → `OK`, `recordedCents: 6000`.
   - Observation slice now ends with `custom_work`; `domains` is unchanged (custom work is not an active-domain concept).
3. **Pivot state with aquaculture — fails the guarantee.**
   - Synthetic seed-1 state with apiary + aquaculture pond + diversified + ancillary + postharvest active.
   - `domains` includes `aquaculture`.
   - Observation slice: `sell_power_export, bees, poultry, crop, livestock_processing, postharvest_line, herd, health`.
   - `pond` (relevance 25, catalog index 48) is **not in the slice**; `custom_work` (25, index 46) is also out. They are only visible via `get_profit_levers` (44 visible levers).
4. **Seed-1 reachability limitation.**
   - `build_fish_pond` on `F-001` → `FIELD_NOT_OWNED` (`enablingTool: buy_land`); after `buy_land` (7,344,000 cents) → `INSUFFICIENT_CASH` (16,000,000 required vs ~2,660,000 cash; `borrow_operating_line` ceiling 5,000,000).
   - `convert_field_to_energy { technology: 'solar' }` → `INSUFFICIENT_CASH` (36,000,000 required vs 10,000,000 cash).
   - So the default seed-1 farm cannot demonstrate an aquaculture/diversified pivot through public tools without selling assets or a different seed.

## Findings

- **What works:** the trigger is genuine state presence; establishing an apiary changes `domains` and rotates `bees` into the observation; `record_ancillary_income` produces a new `custom_work` lever; state gates are honest in the tool results (they name the enabling tool).
- **Missing / broken:** the active-domain classification (`domains`) and the opportunity relevance scorer disagree on what counts as a domain; `aquaculture` appears active while its only lever is starved from the slice. Most enterprise seams (`diversified`, `ancillary`, `unextended risk`, `landEnterprise`, `postharvest`) never appear in `domains` at all. Seed 1 has no affordable aquaculture/diversified path, so the benchmark's own reference seed cannot exercise those pivots.
- **Evidence class:** `source-verified`, `runtime-probed (seed 1)`.

## Fix pointers

- **F-01 / F-06** in [findings-and-fixes.md](findings-and-fixes.md): derive relevance from the shared active-domain map (or add the enterprise domains to `activeDomains`), and give an active domain at least one guaranteed slot in the slice.
- **F-07**: a reachability note for the seed-1 pivot; consider a scenario/seed where a mid-year domain pivot is affordable.

