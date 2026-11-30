# Gate 04 — Propagating

Real callers carry damage to stored grain, livestock, covered machines, water, automation and energy loads.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Spoilage to market | Failed-bin factor in settlement | src/farmbench/engine/market-system.ts#failedStorageSpoilageFactor |
| Barn to herd | Capacity loss reaches housing | src/farmbench/engine/housing.ts#HOUSING_SQ_FT_PER_HEAD |
| Shed to machines | Cover gates lay-up cold/storm loss | src/farmbench/engine/machinery-system.ts#layUpCoverActive |
| Water to livestock | Status consumed in livestock tick | src/farmbench/engine/livestock-tick.ts#waterSystemStatus |
| Power to automation | Load gated on availability | src/farmbench/engine/power-system.ts#installedAutomationLoadKw |
| Fuel to machines | Burn against reserve | src/farmbench/engine/machinery.ts#fuelBurnAgainstReserve |
| Incident to assets | Playbook asset effect writer | src/farmbench/engine/emergency-response.ts#applyPlaybookAssetEffect |
| Storage fire | Explosion/combustion Night chain | src/farmbench/engine/infrastructure-assets.ts#applyStorageExplosion |
| Greenhouse to crop | Disease factor on stand | src/farmbench/engine/greenhouse-climate.ts#greenhouseDiseaseFactor |
| Digester load-shed | Skip-all mode referenced | src/farmbench/engine/diversified-enterprises.ts#POWER_LOAD_SHEDDING_MODE |

Verdict: Pass — spread paths have traced callers.

Evidence class: source-verified
