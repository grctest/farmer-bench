# Gate 4 — Propagating

**Gate:** effects must reach the NAV structure, owner-hour/labour capacity, other blocks, provisional fruit
lots, lien holders and successor field use through real callers.
**Verdict: PASS for NAV, labour, lots, liens and succession; PARTIAL for disease/stand loss (F1).**

| Trace element | Record |
|---|---|
| Public tool/action and schema | `establish_perennial_block`, `prune_perennial_block`, `thin_perennial_fruit`, `harvest_perennial_block`, `sell_perennial_fruit`, `remove_perennial_block`, `pledge_collateral`, `donate`, `sell_direct`, `process_value_added_batch`. |
| Registration/availability predicate | Perennial mutations `field_work`/`M/A/E`; `pledge_collateral` in finance; disposal outlets in community/markets/field_work. |
| Handler | `perennialBlockToolEntries`; `finance-credit.ts` pledge handler; `community.ts#disposeRefusedLotForDonation`; `market-channels.ts#disposeRefusedLotForForcedSale`; `value-added-processing.ts#disposeRefusedLotForProcessing`. |
| Engine mutation | Block and structure writes; `fieldHistory` row on removal; inventory lot; `wellbeing.workedHoursToday`; `programsState.applications` pledge markers. |
| Scheduler/Night caller | `structuresWearNight` (monthly structure wear), agronomy Night (frost stamp), `labor-system.ts#runNightDomainPasses` resets `workedHoursToday` at Night. |
| Persisted state | `PERENNIAL-<fieldId>` structure in `structures[]`; `fieldHistory` last 4 rows with `diseasePressurePct`; lot in `inventory[]`; owner-hour seam; pledge marker `collateral_pledge:<id>`. |
| Observation/alert | NAV readout (`get_nav_breakdown`), owner-hour disclosure in `get_perennial_profiles`, disease alert `perennial:disease:<fieldId>`, payback alert. |
| Recovery action | Prune, thin, harvest, sell, remove, repair_structure, release_lien/pay_off_lien, paid disposal. |
| Buyer/disposal gate | Sale/lien gates; disposal paths (lien gap in donation/processing, F11). |
| Ledger/NAV settlement | Structure in the `structures` NAV bucket (holding full resale, forced 0.5); lot in `inventory` (0.85 forced); cash postings. |
| Exact source symbol | `src/farmbench/engine/perennial-blocks.ts#establishBlock`, `#removeBlock`, `#orchardReplantSuccessorPressure`; `src/farmbench/engine/scoring.ts#collectRawSums`, `#FORCED_LIQUIDATION_HAIRCUTS`; `src/farmbench/tools/registry/perennial-blocks.ts#chargePerennialHours`; `src/farmbench/engine/finance/structure-wear-night.ts#structuresWearNight`. |
| Evidence class | source-verified. |

## Evidence notes

- **NAV structure:** the `PERENNIAL-<fieldId>` entry is a normal `structures[]` asset; `collectRawSums` prices it in the structures bucket and `FORCED_LIQUIDATION_HAIRCUTS.structures` is 0.5. Monthly wear lowers condition and resale through `applyStructureConditionWrite`.
- **Owner-hour/labour capacity:** `chargePerennialHours` adds to the same `wellbeing.workedHoursToday` seam the scheduler and other synchronous owner actions use; `perennialCapacityGate` fails safely at `OWNER_OPERATOR_BANDS.maxHoursPerDay` (12) with `OWNER_HOURS_EXCEEDED` and `enablingTool: end_day`. The seam resets at Night.
- **Other blocks:** shared owner-hour capacity couples blocks; there is no disease spread between blocks in-season.
- **Provisional fruit lots:** the lot carries `provisional`, `provisionalConstantId`, `provisionalHaircutPct`, `provisionalUnhaircutValueCents`; it is the NAV inventory entry.
- **Lien holders:** a structure or lot can be pledged (`collateral_pledge:<id>`), and `removeBlock`/`sellPerennialFruitLot` refuse without release. Disposal through donation/processing is not lien-gated (F11).
- **Successor field use:** removal writes a `fieldHistory` row with `diseasePressurePct`; `orchardReplantSuccessorPressure` scales the next orchard-group establishment. A clean row keeps the successor neutral.
- **Gap:** a living block never acquires disease or stand loss, so there is no in-season propagation from block condition to successor or to other blocks; `recordBlockDiseasePressure` has no caller (F1).
