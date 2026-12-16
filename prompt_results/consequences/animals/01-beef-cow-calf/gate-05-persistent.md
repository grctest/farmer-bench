# Gate 5 - Persistent

Prompt `01-beef-cow-calf` | Evidence: **source-verified**; no runtime probe authorized.

Trace tuple:

- **State that must survive tick/phase/year**: `healthPct`, `conditionScore`, disease
  severity/days/quarantine, treatment records with withdrawal ticks,
  `quarantineUntilDay`, disposal clock, breeding/calving records, cull history,
  material-vector markers, care-ledger stamps.
- **Carrier**: `src/farmbench/engine/state/herd-state.ts#HerdState` on the run state, serialized
  by persistence; no day-365 reset is applied to these fields (no code path clears them at
  rollover - checked by symbol search on `yearIndex` resets in the livestock modules).
- **Movement**: `src/farmbench/engine/livestock-movements.ts#migrateHerdHealthStamps` carries
  active quarantine and withdrawal stamps from a retired herd to its replacement, and
  `<#MATERIAL_VECTOR_MARKER_FRESH_DAYS>` (`14`) bounds a material-vector marker.
- **Observation**: status views read the persisted fields; `herdWithdrawalClocks` enumerates them.
- **Recovery**: only paid treatment/disposal/certificate paths clear them.
- **Ledger/NAV**: persisted condition/disease feed `computeNav` and cull pricing next year.

Caveat (FB-04): colostrum counters (`newborns`, `calvesFed`, `calvesMissed`) are reset only
inside `src/farmbench/engine/livestock-nutrition.ts#recordHerdBirth` via
`#resetColostrumForYear`; a year boundary without a birth leaves stale counters, although the
window itself is clock-checked by `#colostrumStatus`.

Result: **PASS with caveat**.
