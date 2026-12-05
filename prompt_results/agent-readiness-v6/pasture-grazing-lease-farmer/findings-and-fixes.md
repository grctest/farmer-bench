# Findings and fixes — pasture/grazing farmer (81)

## Critical
### F-GRAZE-1 — Fresh paddocks can never be rotated/grazed onto (rotation deadlock)
- Evidence: stage 3. `establish_paddock` sets `restDays:0` (`registry/housing.ts:850`); `checkRotation` requires ≥21 (`grazing.ts:390-395`); only increment is rotate-away +7 (`registry/housing.ts:535` via `restHousingPaddock:83-113`) which itself requires a rested destination (`:496-503`); no Night increment (`extendPaddockRest` callerless, grep); scenario seeds no paddocks (`scenario.ts` grep: no `paddocks`).
- Fix (any one): (a) Night sweep incrementing every paddock's restDays by 1 and applying `restPaddockGrowth(days:1)` — in the livestock tick beside field regrowth (`livestock.ts:420-444`); (b) establish new paddocks with `restDays = PADDOCK_REST_DAYS_REQUIRED` (they are rested by construction); (c) derive rest from a persisted `lastGrazedDay` stamp vs clock. (a) is the honest mechanic.
- Regression (+): establish two paddocks for one herd, rotate A→B after B rests, graze B, rotate back after 21 nights. (−): entering a paddock at restDays 20 still refuses `PASTURE_REST_REQUIRED` (and now surfaces that code, F-GRAZE-7).

## High
### F-GRAZE-2 — Free caller-sized paddocks + unbounded graze days mint feed reserve; fence repair free
- Evidence: establish: no ledger/cost, caller `acres`/`forageKgHa` (>0 / ≥0 only, `housing.ts:350-391`), tool passes caller forage (`registry/housing.ts:844-854`); graze: `days` used unbounded (`:620-630`), no clock advance; credit at nominal value (`housing.ts:482-503`). Fence repair free (`registry/housing.ts:425-434`).
- Fix: price establish per acre (tie to `grazingLeaseCents`/band or require a lease/pastureField binding), cap `forageKgHa` at the published ceiling (4,000 field cap), cap graze `days` to elapsed days since last graze / ≤7 with clock check, charge fence repair via `postLedgerEntry` like `heat_paddock_water`.
- Regression (+): leased-field-backed paddock grazes within days/acres bounds and reserve credits match demand. (−): establish 10,000 acres/10⁹ kg/ha or graze 365 days in one call ⇒ rejected/clamped; repeated fence repair without breakage charges 0 and breaks again only via Night failure.

### F-GRAZE-3 — Density aggregates all pasture acres; intake eats only the first field (prompt F1)
- Evidence: stage 5 (`livestock-tick-helpers.ts:140-165` vs `livestock-tick.ts:1268-1284`).
- Fix: make `pastureIntake` iterate eligible fields (consume in order until wanted met, debiting each), and compute density over the same eligible set (forage>0 or assigned); or compute density per eaten field and take the worst.
- Regression (+): two leased fields, herd demand spanning both ⇒ both debited, intake = demand (until stocked out). (−): second field at forage 0 ⇒ density unchanged by its acres; overstock penalty fires at >sustainable on eaten acres.

## Medium
### F-GRAZE-4 — lease_pasture defects: honored inputs listed as ignored; bound-field rent/acres mismatch; duplicate ids brick (shared with 80)
- Evidence: stage 2 (`leases.ts:1180-1184,1240,1251`; invariants `invariants.ts:1311-1328`).
- Fix: as 80 F-LEASE-1/F-LEASE-6; for bound field use `acres = min(requested, boundField.acres)` consistently for rent, agreement, and pastureAcres.
- Regression: per-AUM call ⇒ `ignoredArgs` excludes honored keys; 5-acre request on 20-acre bound field ⇒ rent and pastureAcres both 5; duplicate leaseId/second lease on same field ⇒ clean rejection, invariants pass next tick.

### F-GRAZE-5 — Caller-forged weather (`tMinC`) gates rotation water; heater re-charges when already heated
- Evidence: `registry/housing.ts:492-496,571,611` (tMinC input, default 10); heat handler charges unconditionally (`:668-675`).
- Fix: derive tMinC from state weather (seeded daily tMin used elsewhere, cf. `livestock.ts` runWx) and echo caller value as ignored; short-circuit heat when already `waterHeated` with `ALREADY_HEATED`.
- Regression (+): frozen night + unheated paddock ⇒ `WATER_FROZEN` regardless of supplied tMinC. (−): second heat call ⇒ no second 2,500c debit.

### F-GRAZE-6 — Paddock ceiling degradation/recovery discarded by the tool adapter; no nightly paddock regrowth
- Evidence: stage 4 (`grazingPaddockFor:60-73`, persist mappings `:517-523,635-641`, fixed 7-day rest `:104`).
- Fix: persist `forageCeilingKgHa/forageCeilingMaxKgHa` on `HousingPaddockState` (housing.ts type) and round-trip them in graze/rotate/rest mappings; rest days = elapsed clock days since the vacated graze, not fixed 7.
- Regression (+): overgraze below residual ⇒ ceiling drops and stays dropped next call; 21-day rest recovers it toward max. (−): graze at/below residual ⇒ ceiling unchanged.

## Low
### F-GRAZE-7 — Rotation gate codes collapsed to VALIDATION_ERROR in check/graze tools
- Evidence: `registry/housing.ts:588-593,613-619` (only FENCE_DOWN preserved; rotate preserves code `:497-503`).
- Fix: pass through `rotation.code` (PASTURE_REST_REQUIRED/WATER_FROZEN) like rotate does. Regression: rest-20 paddock ⇒ `PASTURE_REST_REQUIRED` from all three tools.

### F-GRAZE-8 — Stale header claims stocking helpers unused; helpers are live
- Evidence: `housing-grazing.ts:3-8` NOTE vs live callers `livestock-tick.ts:1276-1293`.
- Fix: update/remove the NOTE. Regression: none (docs).

## Resolved / prompt-note reconciliation
- Prompt F2 (`ignoredArgs` lists honored rates): still open — F-GRAZE-4.
- Prompt F3 (65th paddock throws TypeError): **resolved on the public path** — `establishPaddockResult` returns `RECORD_CAP_EXCEEDED` at ≥64 (`housing.ts:422-428`), tool returns it with state unchanged (`registry/housing.ts:855-861`). Engine wrapper `establishPaddock()` still throws TypeError (`housing.ts:437-440`) — internal API only; invariants also throw >64 if state is seeded that way (`:623-625`). Not re-reported as open.
- Prompt F1 (first-field intake vs aggregate density): still open — F-GRAZE-3.

## Verdict recap
Technical: Partially functional (field-pasture path); paddock rotation Not functional from fresh opening. Economic: Not verifiable; mint path must close before any viability reading. Runtime: not probed.
