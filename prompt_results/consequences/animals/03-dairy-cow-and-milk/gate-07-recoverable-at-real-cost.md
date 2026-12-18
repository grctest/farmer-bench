# Gate 7 - Recoverable at real cost

Prompt `03-dairy-cow-and-milk` | Evidence: **source-verified**; no runtime probe.

## Trace tuple

- **Public tool/action and schema**: `manage_livestock action=collect|treat|milk_screen|dry_off`,
  `manage_dairy action=treat_mastitis|service_cooler|cool_tank|clean_spill|repair_fire`,
  `run_herd_diagnostic kind=scc`, `process_livestock`, `cull_livestock`, `buy_livestock`.
- **Registration/availability predicate**: as gate 1.
- **Handler**: the handlers named in gate 1.
- **Engine mutation**: herd/lot/ledger mutations per action.
- **Scheduler/Night caller**: the Night dump is automatic; every paid action is a tool call.
- **Persisted state**: `treatments`, `scc`, `mastitis`, `cooler`, `tankTempC`, `incident`,
  `productSpillSourceId`, `lactationDay`, herd value.
- **Observation/alert**: recovery hints in `get_dairy_status`, refusal `enablingTool`s.
- **Recovery action**: table below.
- **Buyer/disposal gate**: withdrawal/hold gates re-check after recovery.
- **Ledger/NAV settlement**: table below.
- **Exact source symbol**: `COOLER_SERVICE_COST_CENTS = 4500`, `COOL_TANK_COST_CENTS = 900`,
  `VET_VISIT_FEE_CENTS = 8000`, `HEALTH_TASKS.scc.costCents = 800`,
  `dairyIncidentCleanupCostCents = 600 * points`, `recordTreatment`, `removeHeadAndValue`.
- **Evidence class**: source-verified.

## Recovery comparison (integer cents)

| Failure | Paid action | Cash | Labour/withdrawal | Milk quantity | Residual damage |
|---|---|---|---|---|---|
| Skipped milkings | `collect` on cadence | 0 tool fee; milking hours and optional wage | none | `missedMilkings` resets, but the missed day's increment is gone | SCC/mastitis may already have risen |
| Mastitis | `manage_dairy treat_mastitis` | `8000` | 16-tick milk withdrawal | Cases cleared, SCC `<= 80` | Treatment history and withdrawal remain |
| Udder health screen | `run_herd_diagnostic kind=scc` | `800` | none posted | Can lower or raise SCC; can clear cases without withdrawal (finding `DC-02`) | A false positive adds mastitis and withdrawal |
| Cooler | `manage_dairy service_cooler` | `4500` | none | Protects future yield; does not cool now | Capacity is ambient-sized; repeat calls charge again (finding `DC-08`) |
| Tank too warm now | `manage_dairy cool_tank` | `900` | none | Restores `3 C` | Repeat calls charge again |
| Tank hygiene | **none** | - | - | - | No tank-cleaning state exists (finding `DC-07`) |
| Spill/fire incident | `manage_dairy clean_spill|repair_fire` | `600 * points` | one claim per phase | Consumes severity, keeps bounded history | Residual severity `0.75x` remains |
| Dump | automatic Night only | loss posting | none | Held units zeroed | No manual dump verb (`lifecycle-verbs.ts` says unavailable) |
| Dry-off | `manage_livestock action=dry_off` | 0 | irreversible until calving | Stops milk | Cow stays dry if never rebred |
| Cull/replace | `process_livestock` then `buy_livestock` | replacement `200000`/head plus starter feed | sale gate must clear | New lactation starts at the state-derived day | Herd id changes; stamps migrate only through `replacesHerdId` |

## Once-only evidence

- `treat_mastitis` posts a phase-keyed once posting: a second call in the same phase returns
  `PRECONDITION_FAILED` (`ledger === state.ledger`).
- `clean_spill`/`repair_fire` use `dairy-cip:<herd>:<kind>:<year>:<day>:<phase>` and a care-task
  claim, so one claim per phase.
- `cleanDairyProductSpill` uses `dairy-product-spill-cleanup:<sourceId>`.
- `service_cooler` and `cool_tank` have **no** once key: each call posts again with no
  incremental state.

Result: **PARTIAL** (bounded paid recovery exists for mastitis, cooler, tank cooling and CIP;
no tank cleaning, and two paid actions are not once-guarded).
