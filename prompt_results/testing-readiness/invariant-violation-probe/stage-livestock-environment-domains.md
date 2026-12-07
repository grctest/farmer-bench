# Stage: livestock, environment, waste, sensing and advanced domains

## Evidence matrix

| Family | Source symbol | Present | Structural checks verified | Result |
| --- | --- | --- | --- | --- |
| Livestock/apiary | `assertLivestock`, `assertApiaryContracts` | yes | sow cap, apiary fee share | Functional (sampled) |
| Waste | `assertWasteState` | yes | ordering, spill ids, clock | Functional (source-verified) |
| Sensing/marketing/water | `assertSensingMarketingWaterState` | yes | 400-entry caps, forecast horizon, water rights | Functional (source-verified) |
| Advanced systems | `assertAdvancedSystemsState` | yes | 400-entry cap, run-config bounds | Functional (source-verified) |
| Manure | `assertManureStorageMassConservation` | yes | mass conservation | Functional (source-verified) |
| Insurance | `assertInsuranceState` | yes | claim clock, paid-without-notice | Functional (source-verified) |
| Domain capabilities | `assertDomainCapabilities` | yes | enabled⇒present | Taxonomy gap INV-03 |

## Trace

- Tool/schema: these seams are populated by domain tools; the hub validates the resulting state.
- Registration/availability: each family is imported and called by the hub (`src/farmbench/engine/state/invariants.ts:150-200`).
- Handler: `assertLivestock` (`src/farmbench/engine/state/invariants-livestock.ts:299`) bounds `sowHead` by `MAX_SOW_HEAD` read from state (`invariants-livestock.ts:339-342`, constant at `src/farmbench/engine/livestock-constants.ts:25`). `assertApiaryContracts` recomputes settled fees from `POLLINATION_BOOKING_FEE_SHARE = 0.25` (`src/farmbench/engine/apiary-booking-fee.ts:2`; use at `invariants-livestock.ts:584`).
- `assertInsuranceState` (`src/farmbench/engine/state/invariants-insurance.ts:14-129`) checks unique policy ids, non-negative safe-integer premiums/settlements, no future claim/coverage/settled years, paired loss/report days within 1..365 with report ≥ loss, adjuster hold bounded by reported day and 372, and requires a noticed, documented, same-year claim before a positive settlement. This matches `lat.md/invariants.md:15`.
- `assertWasteState` (`src/farmbench/engine/state/invariants-waste.ts:7`), `assertSensingMarketingWaterState` (`src/farmbench/engine/state/invariants-sensing-marketing-water.ts:70`, cap constant at line 66), and `assertAdvancedSystemsState` (`src/farmbench/engine/state/invariants-advanced-systems.ts:212`, cap at line 33) are present and wired.
- `assertManureStorageMassConservation` (`src/farmbench/engine/state/manure-invariants.ts:322`) returns early without the opt-in storage/mass seam and otherwise reconciles facility levels, per `lat.md/invariants.md:37`.
- Engine mutation: all are read-only validators.
- Scheduler/Night caller: hub at the night close or when `validateAlways`.
- Persisted state/invariants: same hub on snapshot read.
- Observation/alert: `TypeError` naming the subsystem.

## Domain capability

`assertDomainCapabilities` (`src/farmbench/engine/active-domains.ts:110-117`) throws a bare `Error`; see `INV-03` in `stage-hub-and-foundation.md`. The capability map itself distinguishes `enabled` from `present` (`active-domains.ts:59-107`), which is the documented behavior.

## Evidence class

Source-verified (file:line), sampled per family. Runtime not re-probed.
