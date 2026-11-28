# Stage 6 — Manure overlap (nitrogen-MRTN steward farmer)

**Frame:** seed 1 (not probed) · rulesetId `standard` · opening scenario: default/base (not probed) · horizon 365 days (1460 ticks). **Verdict: Not verifiable (reachability-limited).**

`apply_manure` (`*`) and its nutrient/incorporation/volatilization helpers are source-present, but reachability depends on the recorded opening scenario (not probed); no livestock enterprise is added for this persona.

## Evidence matrix

| Item | Current source | Evidence class |
|---|---|---|
| `apply_manure` (`*`) | `manure.ts#manureToolEntries:734` | source-verified |
| Nutrient calculation | `manure-application.ts#calculateManureNutrients:456` | source-verified |
| Incorporation/volatilization | `manure-application.ts#manureIncorporationTiming/#manureVolatilizationLossFraction` | source-verified |
| Read-tool manure credit disclosure | `observe.ts:747-768,810-821` (`appliedToBand:false`) | source-verified |

## Complete trace

- **Public tool/action & schema:** `apply_manure` is a `*` read/write tool in `manure.ts#manureToolEntries`.
- **Registration & availability:** single entry; gated by `availableToolsForState` on opening state (not probed).
- **Handler:** resolves species/profile units into soil pools and compliance records.
- **Engine mutation:** soil N/P/K pools and compliance record updated.
- **Scheduler/Night caller:** manure compliance records are read by the MRTN read tool (`observe.ts:747-768`) for disclosure only (`appliedToBand:false`).
- **Persisted state/invariants:** records persist; no double-counted credit (read tool marks manure as reported-not-applied).
- **Observation/alert:** MRTN tool reports `manurePoolLbNPerAcre` with `appliedToBand:false` (`:810-821`).
- **Ledger/NAV settlement:** n/a for the overlap read path.
- **Exact source symbols:** `manure.ts#manureToolEntries`, `manure-application.ts#calculateManureNutrients`, `observe.ts#get_corn_mrtn_n_rate_band`.

**Conclusion:** Mechanics source-supported; reachability not runtime-probed. Manure credit is explicitly separated from the MRTN band, preventing double counting in the read tool.
