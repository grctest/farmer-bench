# Stage 3 - Feedstock

Does manure move into the digester in state, and does herd size change output?

## Design intent

- `lat.md/environmental-systems.md#Manure storage and valorization` - the manure-storage seam tracks physical fill volume, export and on-farm composting; application, haul and compost withdrawals consume the herd pool and stored volume together through `removeManureFromPool` and `drawManureFromStorage`.
- `lat.md/enterprise-economics.md#Diversified enterprises` - `buildDigester` gates on herd size; `applyDigestate` returns nutrients through the soil path.

Nothing in the design docs says manure is routed into the digester; the prompt's persona assumes it. The audit tests whether that route exists.

## Live trace

- `src/farmbench/engine/diversified-enterprises.ts#buildDigester` (`:1123`) reads only `state.livestock` head; it never reads `herd.manureKg`, `extendedSystems.manureStorage` or any manure pool.
- `src/farmbench/engine/diversified-enterprises.ts#settleBiogasRevenue` (`:1259`) computes `head` (`:1279`) and `digestateKg = Math.max(1, head * DIGESTATE_KG_PER_HEAD_PER_SEASON)` (`:1280`, 10 kg/head/season). No manure quantity is debited anywhere in the function.
- Grep of `digester|biogas|digestate` across `src/farmbench` shows the words only in `diversified-enterprises.ts`, `tools/registry/diversification.ts`, `structures.ts`, `coop-system.ts` (a count), `tool-codes.ts`, `input-schema-fallbacks` and the scripted/lens harness. The manure modules (`manure-storage.ts`, `manure-application.ts`, `waste-system.ts`, `automation-effects.ts`) have no digester reference.
- The herd manure pool is consumed by `src/farmbench/engine/manure-storage.ts#advanceManureStorageNight`, the manure application tools, and automation-effect manure handling - never by the digester.

## Probe (seed 1)

| Scenario | `feedstockHead` | `digestateKg` | `annualRevenueCents` | cash delta |
|---|---|---|---|---|
| 100 layers, digester built | 100 | 1,000 | 1,000,000 | +997,000 |
| 0 head (livestock retired), digester kept | 0 | 1 | 1,000,000 | +999,997 |

Herd size changes only the digestate coproduct quantity (10 kg/head), not the revenue. With zero herd the settlement still mints 1 kg of digestate via the `Math.max(1, ...)` floor.

## Verdict

**Missing as a feedstock loop.** The digester is a head-count abstraction: no manure enters it, no mass balance is kept, and the herd gate at construction is the only place the herd matters for cash. Revenue flatness is a declared product decision (`BIOGAS_REVENUE_IS_FLAT = true`, `diversified-enterprises.ts:295-300`), so it is not a bug by itself - but the documented "herd-size gated" framing plus a real manure system makes the missing feedstock link a genuine gap, and the zero-herd settlement shows the gate doesn't hold after construction.

## Fix

- Either wire the digester into `manure-storage`/herd manure: consume kg from `removeManureFromPool` + `drawManureFromStorage`, keep the mass balance checked by `assertManureStorageMassConservation`, and scale digestate by consumed feedstock; or
- explicitly recast the digester as a flat-rent contract with a head-count coproduct (rename `feedstockHead`, drop "feedstock" language, and remove the herd gate from the narrative) and refuse the `Math.max(1, ...)` floor at zero head.
- Add a settlement-time head check (`DIGESTER_MIN_HEAD`) or a documented capacity check against the structure's `capacity` stamped at build.
