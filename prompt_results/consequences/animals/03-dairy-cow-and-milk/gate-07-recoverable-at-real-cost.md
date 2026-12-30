# Gate 7 — Recoverable at real cost

**Verdict: Pass.**
Evidence class: `source-verified`. No runtime probe.

## Required proof

Milking cadence, udder treatment, diagnostic, cooler service, cleaning, dumping, dry-off and replacement are reachable, bounded and charged once.

## Complete trace tuple

| Trace element | Value | Evidence class |
|---|---|---|
| Public tool / action and schema | `manage_livestock action=collect`; `manage_dairy action=treat_mastitis`; `run_herd_diagnostic kind=scc`; `manage_dairy action=service_cooler`; `manage_dairy action=cool_tank`; `manage_dairy action=clean_spill|repair_fire`; `manage_livestock action=dry_off`; `cull_livestock`; `buy_livestock` | source-verified |
| Registration / availability predicate | livestock domain; `M/A/E` | source-verified |
| Handler | `manageDairy` inline handler; `dryOffLivestock`; `cull_livestock`; `buyLivestock`; `runHealthDiagnostic` | source-verified |
| Engine mutation | treat: `mastitis=0`, `scc<=80`, `treatments` append 16 ticks; service_cooler: `cooler.capacityCPerTick = servicedCoolerCapacityCPerTick(ambient)`, `working:true`, stamps service day; cool_tank: `tankTempC = 3`; clean: `incident.severityPoints = residualSeverity`; dry_off: `lactationDay=305`, `productUnits=0`, `mastitis-1`, `scc<=300`; cull: `removeHeadAndValue`; buy: new herd row + ledger | source-verified |
| Scheduler / Night caller | Next-night tick applies the recovered state; no timer required | source-verified |
| Persisted state | Cooler seam, `tankTempC`, `treatments`, `incident.severityPoints/history`, herd row removal, new herd id | source-verified |
| Observation / alert | `get_dairy_status` (installed vs required capacity, hold, withdrawal); return `data` names costs and new state | source-verified |
| Recovery action | The tools above are the recovery paths | source-verified |
| Buyer / disposal gate | Residual withdrawal/hold remains until its tick elapses; a replacement cow carries no minted premium (buy price is catalog-derived) | source-verified |
| Ledger / NAV settlement | `treat_mastitis`: `veterinary`/`cash` debit `VET_VISIT_FEE_CENTS`, once-keyed per herd-phase; `service_cooler`: `repairs`/`cash` 4500c; `cool_tank`: `utilities`/`cash` 900c; CIP: `repairs`/`cash` `600c/point`, once per phase; `dry_off`: no ledger; `cull`: write-off; `buy`: purchase cash entry | source-verified |
| Exact source symbol | `src/farmbench/tools/registry/animal-care.ts#animalCareEntries` (`manage_dairy`); `src/farmbench/tools/livestock/registry-livestock-husbandry.ts#dryOffLivestock`; `src/farmbench/engine/dairy-operations.ts#cleanDairyProductSpill`, `#servicedCoolerCapacityCPerTick`, `#consumeDairyIncidentTick`; `src/farmbench/tools/livestock/registry-livestock-sales.ts#buyLivestock`, `#sellLivestockProduct` | source-verified |

## Gate verdict detail

- All seven recovery actions exist and are priced. Duplicate charging is guarded:
  - mastitis treatment uses `onceKey = dairy-mastitis-treatment:<herd>:<year>:<day>:<phase>` and returns `PRECONDITION_FAILED` if the ledger did not change;
  - CIP uses `dairy-cip:<herd>:<kind>:...` and `careTaskClaimedThisTick`;
  - cooler service and cool tank use a plain `payCost` without a once-key; they are naturally bounded by cash and by the state effect (cooling to target / restoring capacity) rather than by an idempotency ledger.
- Residual damage: treatment leaves the withdrawal active for 16 ticks and does not remove a persisted milk hold; a new lactation does not clear a treatment; `scc` after treatment is `min(prior, 80)`; cooler service only restores capacity sized to current ambient, so a failed tank still has to cool down.
- Replacement cost is catalog-derived (`purchase_price_cents_per_head = 200000` for `dairy_cow`); a replacement herd is a real cash debit and does not inherit prior SCC (fresh state).

## Regressions for this gate

- **P-R1 (positive):** a herd at `scc = 400, mastitis = 1` after `manage_dairy action=treat_mastitis` has `mastitis = 0`, `scc = 80`, one `veterinary`/`cash` ledger pair, and a 16-tick withdrawal that blocks milk sale; a second call in the same phase returns `PRECONDITION_FAILED`.
- **N-R1 (negative):** with no active mastitis and `scc = 80`, `treat_mastitis` returns `PRECONDITION_FAILED` and posts no ledger entry.
