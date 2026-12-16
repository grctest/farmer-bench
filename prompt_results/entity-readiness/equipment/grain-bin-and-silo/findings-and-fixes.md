# Findings and fixes - The grain-bin-and-silo manager (grain_bin_hopper / grain_bin / silo)

Ranked Critical / High / Medium / Low. Each finding names the exact source authority to change and a paired regression scenario.

| ID | Severity | Status | Title |
|---|---|---|---|
| GB-SILO-SEAM | High | Historical, not re-verified | The silo has no storage structure, only an infrastructure asset |
| GB-HEAT-TEMP | Medium | Historical, not re-verified | Silo heating uses a fixed 25 C assumption |
| GB-OPEN-RESALE | Medium | Historical, not re-verified | Published resale anchor is not the cash realisation |

## GB-SILO-SEAM - The silo has no storage structure, only an infrastructure asset

**Severity:** High  
**Status:** Historical, not re-verified

**Claim.** The opening includes a `silo` infrastructure asset but no storage structure that can hold grain under its identity, so the silo's advertised storage role cannot be used.

**Evidence.** Prompt note records GB-05 as High; opening structures are `src/farmbench/engine/scenario.ts#STRUCTURES` and infrastructure kinds `src/farmbench/engine/infrastructure-assets.ts#INFRASTRUCTURE_ASSET_KINDS`. Not re-probed.

**Fix.** `src/farmbench/engine/scenario.ts#STRUCTURES`

**Regression scenarios.**

- Positive: Grain can be stored in the silo under its own id and its capacity is counted by `storageCapacityAvailable`.
- Negative: Adding the silo structure must not change the hopper bin's capacity or hash when unused.

## GB-HEAT-TEMP - Silo heating uses a fixed 25 C assumption

**Severity:** Medium  
**Status:** Historical, not re-verified

**Claim.** `siloHeatingRisk` assumes a fixed grain temperature instead of the persisted lot temperature, so a warm lot is not distinguished from a cool one.

**Evidence.** Prompt note records GB-02; the helper is `src/farmbench/engine/storage-logistics.ts#siloHeatingRisk` and the lot temperature is recorded on the lot. Not re-probed.

**Fix.** `src/farmbench/engine/storage-logistics.ts#siloHeatingRisk`

**Regression scenarios.**

- Positive: A warmer, wetter lot heats sooner than a cooler one and the threshold (20% moisture and 20 C for 24 h) is evaluated from persisted values.
- Negative: A dry cool lot stays below the heating threshold.

## GB-OPEN-RESALE - Published resale anchor is not the cash realisation

**Severity:** Medium  
**Status:** Historical, not re-verified

**Claim.** The 800,000c opening resale is a book anchor; a real sale prices condition, hours and damage through `realisticResaleValueCents`, so the agent cannot realise the anchor.

**Evidence.** Prompt note records GB-03; the sale path is `src/farmbench/tools/registry/structures.ts#structureSaleGrossCents` with `src/farmbench/engine/machinery.ts#auctionSettlement`. Not re-probed.

**Fix.** `src/farmbench/engine/scenario.ts#STRUCTURES`

**Regression scenarios.**

- Positive: The opening resale equals the same-day sale quote and the write-down appears once, at sale.
- Negative: A maintained structure still sells for more than a storm-damaged one.

Back to the [pack index](README.md).
