# Stage 9 — Profit, invariants and repeatability (`lagoon`)

**Verdict: technical support proven by source; economics not verifiable (no runtime probe).** **Evidence class: source-verified** for structure; no `runtime-probed` claim.

## Evidence matrix

| Gate | Status | Exact evidence |
|---|---|---|
| Mass invariant | Pass | `assertManureStorageMassConservation` checks `filled − applied − hauled − windrowFeed − clampLoss == Σ level` within 1 kg (`state/manure-invariants.ts:338-356`). |
| Cap/identity invariants | Pass | `assertManureStorageState` checks imported caps, unique facility/windrow/haul ids, non-negative `lastHerdKg` (`state/invariants-extra.ts:1376-1419`). F-01 (hardcoded caps) resolved. |
| Invariants run each tick | Pass | `runTick` calls `assertSummaryInvariants` and `assertStateInvariants` (`tick.ts:109-118`); `assertStateInvariants` calls both manure checks (`state/invariants.ts:200-201`). |
| Cash/ledger post once | Pass | `postLedgerEntry` (`ledger.ts:150+`) with `accountBalanceCents` recomputation at every `pay()` call (`manure-storage.ts:289-296`); idempotency markers listed in Stage 8. |
| NAV includes facility & MMP liability | Pass | `manureFacilityNavValueCents` in `structures` (`scoring.ts:789-796`); `complianceLiabilityNavValueCents` in `obligations` (`scoring.ts:835-837`); both in `NavBreakdown` audit buckets with neutral defaults. |
| Year-boundary persistence | Pass (static) | `haulsForYear` filters by `yearIndex` (`manure-storage.ts:733-740`); `mmpCadenceWindow` iterates due years (`manure-management.ts:121-134`); `lastAnnualFeePaidYearIndex` persists (`tools/registry/compliance.ts:236-242`); overflow marks cleared by freeboard (`:618-623`); `manureStorageLastHerdKg` re-snapshotted each night (`:697`). |
| Technical support | Supported (static) | All 9 stages have live engine callers and persisted seams. |
| Economics | **Not verifiable** | No fixed-seed 365-day dispatcher run was executed; no profit figure is claimed. |

## Reconciliation (source-derived, not runtime)

Costs and prices declared in source for one lagoon cycle:

- Registration: `capacityKg × 0.8¢` (`manure-storage.ts:318-340`), carried into NAV `structures` at condition-scaled cost (`scoring-nav-helpers.ts:46-58`).
- Overflow: 18,000¢ per episode for lagoon (`manure-storage.ts:91,596`), posted to `fines`/`cash`.
- Haul export: `freightCostCents(distanceKm, loads)`, revenue `kg × catalog-or-1.2¢/kg`, settled lot value 0 (`manure-storage.ts:747-859`; `MANURE_PROVISIONAL_CENTS_PER_KG = 1.2` at `:725`).
- Compost: 3 turns (1.5 h each) + 60-day cure (2 h) at `loadedWageCentsPerHour` (`manure-storage.ts:102-110,653-668`); finished share 0.55; land return adds a 4,200¢/acre soil-amendment cost (`soil-amendments.ts:28-37`).
- MMP: 25,000¢ initial + 25,000¢ construction permit at ≥ 1,000 AU; annual 15¢/AU bounded 1,500–50,000¢; late penalty 10% capped 45,000¢; construction-review overdue 25,000¢ (`manure-management.ts:17-25,63-76`; `compliance.ts:570-577`).
- Nutrients returned: N/P/K from `MANURE_PROFILE_BANDS` (`manure-application.ts:37-97`), applied at efficacy-scaled rates to field soil and priced in the environmental-quality NAV bucket (`scoring.ts#environmentalQualityBreakdown`).

None of these figures constitutes a measured entity profit: the benchmark's published reference artifacts are `committed-artifact` (dated evidence), and the prompt forbids re-probing runtime or running tests.

## Repeatability

Source supports a second season: year-indexed haul caps, MMP due-year iteration and payment stamps, and stored mass that persists across the day/year boundary all key off persisted `yearIndex`, not tool-call state. Whether a second season actually works end-to-end was **not re-probed**.

## Exact source symbols

`assertManureStorageMassConservation`, `assertManureStorageState`, `assertStateInvariants`, `runTick`, `postLedgerEntry`, `manureFacilityNavValueCents`, `complianceLiabilityNavValueCents`, `haulsForYear`, `mmpCadenceWindow`.
