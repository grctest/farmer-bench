# Stage 5 — Property tax and gains — tax-aware farmer

**Stage verdict: Fully functional by source.**

Recorded persona parameters (not probed): fixed seed example `--seed 1`, ruleset `standard` (`realism_v1` differences noted separately), default opening scenario, 365-day horizon / 1,460 ticks.

Every row below is labelled **source-verified** or **committed-artifact**; runtime behavior is **not re-probed** in this audit.

## Evidence matrix

| Public tool / action | Exact schema / aliases | Registration & availability | Handler → engine mutation | Scheduler / Night / settlement | Observation / recovery | Evidence class & source |
|---|---|---|---|---|---|---|
| `propertyTaxNight`, `buy_land`/`sell_land` | engine + M/A/E tools | obligations-night + leases registry | `applyPropertyTax` and `landSaleGainCents`/`postLandSaleGain` post once | Night property-tax pass | installments and gain observable | source-verified |
| `sell_machine`/`sell_structure` | M/A/E tools | machinery/structures registries | `applyPendingAssetSaleGains` (`tax.ts:912`) posts disposal gains with basis and markers | Night lifecycle | no parity gap | source-verified |

## Complete trace

Land sale gains and machine/structure disposal gains are both posted with basis and once-per-year markers; parcel closing costs are engine-derived. The stale 'no equipment gain parity' claim is resolved (TAX-04). No finding.
