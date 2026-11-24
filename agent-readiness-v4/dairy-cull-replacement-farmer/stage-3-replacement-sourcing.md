# Stage 3 — Replacement sourcing (v4)

**Intended behavior (lat.md).** The agent can buy a mature, honest-baseline replacement into a housing-capped herd (`lat.md/livestock.md#Herds`, `lat.md/livestock-systems.md#Genetics and breeding`).

**Works now (v3 DCR-01 closed).** `buyLivestock` maps `adult:true` to `ageDays ≥ 450` (`src/farmbench/tools/livestock/registry-livestock-sales.ts:1085-1095`), seeds `daysSinceBirth` (`:1174`) and a genetics record through `purchaseBirthDate`, which clamps `bornYearIndex ≥ 0` and `bornDay ∈ [1,365]` (`src/farmbench/engine/livestock-cohorts.ts:843-852`). Seed-1 probe: `buy_livestock {speciesId:'dairy_cow', head:5, adult:true, bred:true}` → OK; `end_phase` → OK. Housing capacity is enforced when a facility is named (`registry-livestock-sales.ts:1040-1084`).

**Broken / missing.** A bare purchase without `ageDays` is still an age-0 newborn (DCR-02), so "buy a replacement" is only honest if the agent guesses an age. There is no read tool that reports free stalls; the cap check fires only with an explicit `housingId` (DCR-05). A 30-day survival assertion for a bought adult was not re-run in v4.

**Exact fixes.** Default `daysSinceBirth` to a documented mature age for cattle buys, add `get_housing_status`, and add a survival regression.
