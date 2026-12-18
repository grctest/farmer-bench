# Stage 6 - Tools

- Status: **reachable**; caller prices are rejected (or echoed and ignored);
  discovery labels are partly wrong.
- Docs: `lat.md/tool-domains.md` (Registry groups, Schema fallbacks),
  `lat.md/tool-catalog.md` (Info, compliance, and systems -> Community, events,
  and diversification), `lat.md/tools.md` (Tool contracts and perception).
- Seed: `1`. Probes: `convert_field_to_energy`/`settle_energy_contracts` with a
  caller `priceCents`; `sell_power_export` with spoofed price/tariff/kWh;
  `get_observation` at opening and at day 200 after conversion.

## What works

- `src/farmbench/tools/registry/diversification.ts#diversificationToolEntries`
  is registered by `src/farmbench/tools/registry.ts` (line 195) with no
  availability predicate, so the tools are visible in their phases
  (`convert_field_to_energy`, `settle_energy_contracts`, `sell_power_export`,
  `retire_enterprise` in M/A/E; `get_enterprise_status` in `*`). Entries:
  agritourism 130, convert 131, settle 132, export 132.4, export alias 132.5,
  digester 133, biogas 134, digestate 135, status 136, retire 137.
- Caller prices are refused or ignored:
  - `convert_field_to_energy` with `priceCents: 1` -> `VALIDATION_ERROR`,
    `must NOT have additional properties`.
  - `settle_energy_contracts` with `priceCents` -> `VALIDATION_ERROR`.
  - `sell_power_export` with `priceCents`, `tariffCentsPerKwh`, `exportKwh`
    -> `OK` with `ignoredArgs: ['priceCents','tariffCentsPerKwh','exportKwh']`
    and the engine values (8c tariff, 8,749 kWh). This is the documented
    echo contract, not caller authority.
- The engine-derived tariff is the only price authority
  (`src/farmbench/engine/power-system.ts#catalogPowerPrices`).

## What is broken or missing

1. **Opportunity labels do not match the tools.** Probe at day 200 after
   conversion returned the first opportunity as
   `{id: 'sell_power_export', tool: 'settle_energy_contracts'}` although its
   label is "Settle metered power exports at the engine tariff": the export
   tool is `sell_power_export`, and no export meter exists yet. The same list
   still advertised `{id: 'energy', tool: 'convert_field_to_energy'}` although
   the only field was already converted. `opportunityAvailable` for `energy`
   returns `state.fields.length > 0` (`src/farmbench/engine/profit-opportunities.ts`,
   lines 587-589) without checking for an unconverted field, and the
   `agritourism`/`digester` cases are open on any field or herd (lines 584-586).
   At the opening state the `energy` lever was absent from the top-eight
   observation entirely.
2. **No pre-sale settlement quote.** `get_enterprise_status` publishes only
   today's weather and the advisory per-acre payback; there is no tool that
   prices the season's expected contracted kWh, floor binding or decommission
   discharge before the settlement call. Compare the sale paths that publish an
   engine quote before settlement.
3. **The site status points at the wrong next tool after settlement.**
   `energySiteStatus.enablingTool` is always `settle_energy_contracts`
   (`diversification.ts`, lines 476-504), even when the contract is settled and
   `sell_power_export` is the live action (`get_power_status` is the only readout
   that names the export tool).
4. **A fallback alias claims a handler argument that does not exist.**
   `src/farmbench/tools/input-schema-fallbacks.ts#CROSSFIX_HANDLER_ARG_KEYS`
   declares `convert_field_to_energy: ['technology', 'site']` with the comment
   "every key is read by a handler", but `convertFieldToEnergy` reads
   `fieldId`/`field_id`, never `site`. The generated JSON table records
   `fieldId`/`field_id`/`technology`. The hand-written schema at
   `diversification.ts` lines 199-227 rejects `site`, so the alias is dead.
5. **`settle_energy_contracts` has no declared arguments beyond `action`**
   (`input-schema-fallbacks.json`), so an agent cannot scope a settlement to a
   site or year; that is acceptable today (one site) but does not scale.

## Fix

- Add `unconvertedFieldExists` to the `energy` availability case and switch the
  `sell_power_export` opportunity's tool to `sell_power_export` when
  `exportMeterKwh > 0`, otherwise label it "settle the annual energy contract"
  with `settle_energy_contracts`.
- Publish an engine settlement quote (read-only) using the same
  `energySeasonSolarMjTotal` path and the floor rule.
- Set `enablingTool` from state: `settle_energy_contracts` before settlement,
  `sell_power_export` after it.
- Remove `site` from `CROSSFIX_HANDLER_ARG_KEYS.convert_field_to_energy` (or add
  it to the handler and the hand-written schema).
