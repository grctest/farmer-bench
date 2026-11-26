# Stage 5 — Health and biosecurity

**Verdict:** Partially functional. Treatment/withdrawal, disease progression, welfare and the copper outcome are live and enforced across sale outlets. Residual: no literal FAMACHA/scrapie-named state, and pre-feed mineral disclosure is incomplete. Runtime not re-probed.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| `recordTreatment` persists product/start/withdrawal ticks | `src/farmbench/engine/livestock-health.ts:33-61` | source-verified |
| `withdrawalTicksRemaining` longest outstanding course | `src/farmbench/engine/livestock-health.ts:64-72`, `:90-134` | source-verified |
| Copper 28-day → 112 ticks via `COPPER_TOXICITY_WITHDRAWAL_DAYS*4` | `src/farmbench/engine/livestock-nutrition.ts:74`, `:562-563`; applied `:703-708` | source-verified |
| `advanceHerdDisease` progresses disease | `src/farmbench/engine/livestock-disease.ts:133` | source-verified |
| `herdWelfare` reflects condition/care | `src/farmbench/engine/livestock-welfare.ts:88`, `:142`, `:161` | source-verified |
| `call_vet` reachable in action table and charges ledger | `src/farmbench/tools/livestock/registry-livestock-husbandry.ts:835-884`, `:1506` | source-verified |
| Single sale gate enforces standstill/quarantine/withdrawal/certificate | `src/farmbench/engine/livestock-sale-gate.ts:236-338` | source-verified |
| FAMACHA and scrapie ID not named in source | grep across `engine/`/`tools/`: no `famacha`/`scrapie` symbols; `parasite_check` + `tag_id` are analogs | source-verified |

## Full trace

- **Public tool / exact schema.** `manage_livestock` actions: `treat` (product, doseMlPerHead, route, withdrawalTicks), `call_vet`, `tag_id`, `report_disease`, `standstill_status`, `depopulate`, `movement`, `minerals`, `fec_test`, `drench`, `footbath`, `fly_control`, `parasite_programme` — described at `src/farmbench/tools/livestock/livestock.ts:17`; parasite actions handled at `registry-livestock-parasites.ts:26-160`. `perform_species_chore` (`registry/species-husbandry.ts:38`) for `parasite_check`/`hoof_check`.
- **Registration / availability.** `manage_livestock` gated on `state.livestock.length > 0` (`livestock.ts:18`); `perform_species_chore` requires registered species detail (`species-husbandry.ts:158-164`). All provider-visible and single-registered.
- **Handler.** `treat` → `recordTreatment`; `call_vet` at `registry-livestock-husbandry.ts:835`: rejects when already healthy (`:845-850`), requires 8000¢ cash (`:852-859`), posts `veterinary`/`cash` (`:860-868`), clears disease and +10 health (`:869-883`). Parasite `fec_test` writes `fecEpg`, advised drench (`:35-103`); `drench` uses `drenchEfficacy` (`:103-160`).
- **Engine mutation.** `advanceHerdDisease` (`livestock-disease.ts:133`) advances infection at night; `herdWelfare` (`livestock-welfare.ts:88`) aggregates care/condition; disease/welfare feed `herdDiscipline` and sale gate.
- **Scheduler/Night caller.** Disease advance is a tick system in `runTick` (`tick.ts:80`); health-programme diagnostics and herd-work drench run in the shared night domain pass (`lat.md/machinery-labor.md:23`, committed-artifact; source helper `labor-system.ts#runNightDomainPasses`).
- **Persisted state + invariants.** `herd.treatments[]`, `herd.disease`, `herd.vaccinations`, `herd.parasiteProgramme`, `herd.care[]`, `herd.individuals[].withdrawalUntil*`. `assertLivestock` bounds health (`invariants-livestock.ts:274`); `GENETICS_LEDGER_CAP` bounds genetics records (`lat.md/livestock-systems.md:17`).
- **Observation / alert.** withdrawal alert `withdrawalTicks; call get_herd_status` (`observe-alerts.ts:1275-1279`); due-health tasks and coverage alerts; `get_herd_status` payload includes `withdrawal.ticksRemaining`/`blocked` (`observe-alerts.ts:1473-1476`) and `mineral.copperBand` (`:1469-1472`).
- **Ledger / NAV settlement.** Vet fee debit `veterinary`/credit `cash` (`registry-livestock-husbandry.ts:860-868`); copper vet fee at `registry-livestock-followups.ts:638-657`; cash recomputed from ledger in both. Health/condition write-down reaches NAV (`scoring.ts:389-394`).
- **Exact source symbols.** `recordTreatment` `livestock-health.ts:33`; `checkLivestockSaleAllowed` `:90`; `advanceHerdDisease` `livestock-disease.ts:133`; `herdWelfare` `livestock-welfare.ts:88`; `callVetLivestock` `registry-livestock-husbandry.ts:835`; `livestockSaleGate` `livestock-sale-gate.ts:236`.
- **Evidence class.** source-verified.

## §3 specific checks

- **Treatment + 28-day withdrawal blocks lamb/wool/cull sale:** source-verified via `livestockSaleGate` called on all livestock products (`registry-livestock-sales.ts:446-452`). Pass.
- **Disease progression and welfare:** live night tick; welfare gates processor delivery (`livestock-processing.ts:623-665`). Pass.
- **Unique copper path:** overdose (minerals action) → toxicity treatment/withdrawal → vet 5000+750/head → up to 20% mortality → 28-day withdrawal, each reaching state and ledger. Pass (source-verified).
- **`callVetLivestock` reachable and settles fee:** pass.
- **FAMACHA / scrapie ID:** no literal implementation; `fec_test`/`drench` and `tag_id` are functional analogs (SH-12, Low). There is no per-sheep scrapie tag identifier persisted, so the specific compliance practice is only proxied.
- **Pre-feed copper disclosure:** observation warning uses herd mineral inventory band, not the cattle-mineral lot available in inventory (SH-06, Medium). Partial.
