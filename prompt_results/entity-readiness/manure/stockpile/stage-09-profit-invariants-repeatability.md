# Stage 9 — Profit, invariants and repeatability

**Evidence frame:** seed `1`, `standard` ruleset, default opening, 365-day horizon (recorded, not executed). All rows **source-verified**; no runtime result is claimed.

**Verdict:** **Not verifiable** (source-only). Static structure supports a second cycle, but no fixed-seed 365-day run was executed and one Low invariant-drift finding (L-01) remains open.

## Public tool / action and exact schema

- `manage_manure` (register/status/haul/sell/pile/turn/apply), `apply_manure`, `sell_bulk_lot`, `get_mmp_status`, `get_waste_status`, `get_observation`, `get_nav_breakdown` — all registered once, provider-visible, with the schemas recorded in stages 1–8.
- `get_nav_breakdown` (`observability.ts`, order 6.6) exposes the reconciled NAV including the structures bucket that prices registered manure facilities (`lat.md/scoring.md:29`).

## Registration and availability predicate

Unchanged from prior stages: no hidden state gate for the stockpile tools; NAV read is phase `*`.

## Engine trace: mass, cash, NAV, persistence

| Gate | Source symbol (exact) | Evidence |
|---|---|---|
| Mass conservation | `src/farmbench/engine/state/manure-invariants.ts#assertManureStorageMassConservation:340-356` — `filledKg − appliedKg − hauledKg − windrowFeedKg − clampLossKg ≈ Σ facility.levelKg` (±1 kg); `assertManureStorageState` (`invariants-extra.ts:1376-1480`) checks caps, unique ids, windrow shrink. | source-verified |
| Invariant invocation | `src/farmbench/engine/state/invariants.ts:118, :200-201`; `src/farmbench/engine/tick.ts#runTick:117` calls `assertStateInvariants(current)` each tick. | source-verified |
| Facility value in NAV | `scoring-nav-helpers.ts#manureFacilityNavValueCents:46-58` = registration cost (0.4¢/kg × capacity for stockpile) × condition/100; `scoring.ts#environmentalQualityBreakdown` prices soil N/P/K and structure condition; `lat.md/scoring.md:29,43` documents the bucket as inside `structures`, never double-counted. | source-verified |
| Cash postings once | `manure-storage.ts#pay:251-298` recomputes cash from `accountBalanceCents`; ledger markers/once-keys prevent double posting (`compliance.ts:647`, `waste-system.ts#wasteChargeOnceKey:307`); `appliedTodayKg` excludes `storageDrawn` records (`:539-556`). | source-verified |
| Year boundary | Facility levels, `manureStorageLastHerdKg`, `manureOverflowMarks`, windrows and hauls persist in `ExtendedSystemsState` with no year-scoped reset; `haulsForYear` (`:733-740`) scopes only the 24-haul operating limit so a second season gets a fresh allowance while mass persists. | source-verified |
| Repeatable cycle | Register → Night fill → status → (haul/sell | pile→turn×3→cure 60 d→apply) → setback/winter-gated soil change → MMP cadence filing → NAV/cash settlement; second season repeats with persisted level and cleared haul counter. Source structure supports it; **not executed**. | source-verified (structure only) |

## Economics (source-derived, not runtime-proven)

- Stockpile is the cheapest capacity at `0.4¢/kg` (`manure-storage.ts:318-324`) and carries the smallest overflow fine at `8,000¢` (`:89-93`); a cost-minimising agent has a real, source-verifiable reason to choose it over pit (1.2¢/kg, 12,000¢) or lagoon (0.8¢/kg, 18,000¢).
- Revenue: catalog `manure` product kg price (`catalog/data/products/livestock.json:195-200`) or `MANURE_PROVISIONAL_CENTS_PER_KG = 1.2` (`:725`) on `haul/sell`; freight from `freightCostCents` (`:783`); compost application costs 4,200¢/acre (`soil_amendment.json:22-25`); MMP annual fee 15¢/AU with 1,500–50,000¢ band (`manure-management.ts:21-25`); overflow/collection/notice fines as staged above.
- **No profitability conclusion:** neither generic reference profitability nor one seed establishes entity profitability, and no fixed-seed run was performed. The economic result is **not established**.

## Open caveat (L-01)

`state/manure-invariants.ts#assertManureStorageMassConservation:358-363` hardcodes `12/12/24` for facility/windrow/haul caps instead of importing `MAX_MANURE_FACILITIES`, `MAX_COMPOST_WINDROWS`, `MAX_MANURE_HAULS` from `manure-storage.ts:111-113`. The bounds agree today, so this is drift risk, not a current false rejection. See [findings-and-fixes.md](findings-and-fixes.md).

## "Resolved since prior audit" (historical)

- Prior audit stage 9 (historical `stages.md:15`) flagged the same hardcoded caps (prior F-01) and "no 365-day run"; both conditions persist — F-01 is reopened here as L-01, and the no-runtime limit is restated in [verification.md](verification.md).
