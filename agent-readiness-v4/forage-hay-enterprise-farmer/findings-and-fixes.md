# Findings and fixes — forage/hay enterprise farmer (v4)

Severity-ranked. Every v3 `still-open`, `NEW`, `REGRESSED` or `FIXED`-with-residual finding was re-opened against current source; no runtime probe is claimed ("source-verified, runtime not re-probed" throughout). v3 IDs are retained. **Status is v4 status.**

Severity: **Blocker** = loop cannot complete; **High** = major mechanic wrong/inert or profitability blocked; **Medium** = uncalibrated/misleading/doc mismatch; **Low** = robustness/realism/polish. Status: **FIXED** = verified closed by applied post-v3 work; **still-open** = re-confirmed; **NEW**/**REGRESSED** = first raised or re-broken in v4 (none here).

---

## S6a — High — still-open — Lab RFV revalues book value but not sale price

**Current evidence.** `src/farmbench/engine/forage.ts:374-381` revalues the linked inventory lot's `valueCents` from `resolved.rfv` but the returned record at `:381` is the *forage seam* lot (`{ ...lot, testedRfv: resolved.rfv, valueCentsPerKg }`); the inventory lot update at `:377-379` sets only `valueCents`. `sell_forage` reads `const rfv = (lot as { testedRfv?: number }).testedRfv ?? 100` from the inventory lot (`src/farmbench/tools/registry/markets.ts:495`) and is already willing to scale price by RFV (`:496-499`), so the field is always absent and a tested low-RFV lot still sells at base price. Source-verified, runtime not re-probed.

**Exact fix.** In the inventory update at `forage.ts:374-380`, also write `testedRfv: resolved.rfv` (labelled as test-derived, not caller-trusted); keep the price scaling in `markets.ts:496-499`. Regression: a lot with `testedRfv: 58` must settle below the base-rate lot's `priceCentsPerKg`.

## F1 — High — still-open — Bale work order can complete with no lot and no notice

**Current evidence.** `baleForage` returns `PREREQUISITE` when the windrow is not ready/salvageable (`src/farmbench/engine/forage.ts:407-412`), but `applyForageWorkOrderCompletion` ends with `return baled.ok ? baled.state : state` (`:552-560`): the order is still marked complete by the scheduler, no lot is minted, and no `FORAGE_BALE_BLOCKED` notice is emitted. No `salvageEligible` flag appears in `manage_forage status` (`src/farmbench/tools/registry-work-order-forage.ts:43-125`). Source-verified, runtime not re-probed.

**Exact fix.** Append a `FORAGE_BALE_BLOCKED` notice carrying `baled.code` on failure and keep the order non-terminal (`proposed`/`active`) or return `needs_reschedule`; publish `salvageEligible` in `manage_forage status`. Regression: an unready windrow must not yield a `complete` zero-lot order.

## S7 — Medium — still-open (partial) — Establishment/catalog inconsistencies

**Current evidence.** `FORAGE_CROPS` still publishes `grass_hay` and `corn_silage` (`src/farmbench/engine/forage.ts:29,35`), but a source search of `src/farmbench/catalog` finds no such crop definitions, so they cannot be planted through `plant_field`. Bale tonnage uses the band yield from `FORAGE_CROPS[].yieldKgHa` (`forage.ts:420-442` region), not stand biomass. Source-verified, runtime not re-probed.

**Exact fix.** Add both crops to the plantable crop catalog, or remove them from `FORAGE_CROPS`/status bands; derive tonnage from stand biomass with the band as a bare-field floor; widen the forage profit lever to any `standCanBeCut` field.

## S8 — Medium — still-open (partial) — Cut timing and cure calibration

**Current evidence.** `manage_forage {action:'schedule'}` (`src/farmbench/tools/registry-work-order-forage.ts:43-67`) still has no `forecastWeather`/trafficability gate, while the nightly cure adds moisture and reduces quality on rainy days (`src/farmbench/engine/forage.ts:276-286` region). The salvage bale path (`:407-412`) remains the only recovery for a rain-ruined windrow. Source-verified, runtime not re-probed.

**Exact fix.** Gate mow scheduling on the next 3 days of `forecastWeather`, publish a `cutWindow`/`salvageEligible` hint, and recalibrate drying bands for the planted window with external data.

## F2 — Low — still-open — Capability gate uses catalog-wide machines

**Current evidence.** `src/farmbench/tools/registry-work-order-activation.ts:563-567` builds `fleetCaps` from `catalog.equipment.machines` (all machines), not `state.machinery.machines`; the bound-machine check at `:575-597` is narrower only for specific operations. The seed-1 opening owns no forage cutter/baler, so a plain tractor can activate mow/bale if the catalog advertises the capability. Source-verified, runtime not re-probed.

**Exact fix.** Build `fleetCaps` from owned machines joined to the catalog, or seed a forage cutter + baler in `starting_fleet`.

## F4 — Low — still-open — Forage lot quantity not synced after sale

**Current evidence.** `sell_forage` settles via `sellSpotLot` and returns only sale data (`src/farmbench/tools/registry/markets.ts:500-521`); it never writes `ForageLotRecord.quantityKg`/`depleted`, so `manage_forage status` can still report the pre-sale quantity. `availableForageKg` uses inventory quantity, so cover days stay correct. Source-verified, runtime not re-probed.

**Exact fix.** After settlement, set the matching forage lot's `quantityKg` from the inventory lot and recompute `depleted` via an exported helper in `src/farmbench/engine/forage.ts`.

## N2 — High — PARTIAL (benchmark) / still-open — Profitability floor now enforced

**Current evidence.** `docs/reference/scripted-year-baseline.json:14-44`: seeds 1/2/3 at −478,835 / +945,707 / +1,469,650 cents (seed 1 `profitable: false`, seeds 2–3 `profitable: true`); `scripts/check-reference-year.ts:13,40-55` verifies published profitability flags bidirectionally against recomputed profit (`PUBLISHED_PROFITABILITY_FLOOR_CENTS = 1`). A `forage_byproduct_sale` mechanic scenario is committed with balanced ledger and positive target value flow (`:318-335`), and `custom_hire`/forage seams settle real cash. Source/artifact-verified, runtime not re-probed.

**Residual.** No *365-day forage-only* baseline exists; the mechanic scenario is a short sale probe and the full reference is the mixed scripted farm. **Fix:** add a committed seed-1 forage year with positive hay-sale cash once fixed-cost/yield calibration is available.

## F3 — Low — FIXED — Lab-report letter now routes to a real action

**Current evidence.** `src/farmbench/engine/letters.ts:23-27` still names `requiredAction: 'test_forage'`, and `letterDispatchRequest` still requires `toolName === letter.requiredAction` (`:302-312`), but the letter now dispatches through `letterDispatcher` (`src/farmbench/tools/registry/letters.ts:33-40`), which maps `action === 'test_forage'` to the real `testForageLot` engine action (`:36-39`). The v3 "no tool exists" dead end is closed.

## Fixed paths preserved

S1 activation/settlement; S2 night passes (`src/farmbench/engine/labor-system.ts#runNightDomainPasses`); S3 `sell_forage` (`markets.ts:429-521`); S4 `crop-completion` forage early return; S5 spoilage (`forage.ts:320-355`); S6b shared turnaround; S9 `dailyForageAllowanceKgPerHead`; S10a/S10b lever/status/fallbacks; N3 arg sanitization.

## Post-commit landed-change scan (v4 follow-up)

Re-checked every still-open finding against the landed lien, automation/power, labor, wildlife, imagery, information, work-order, lot/storage, value-added, spatial, fuel, letters, scoring and core changes. No still-open finding in this scenario is demonstrably closed by those commits; each was re-verified against current `src/...` after the commit.

S6a (RFV not copied to the inventory lot), F1 (silent bale completion), S7 (unplantable ids), S8 (no forecast gate), F2 (catalog-wide capability), F4 (forage lot quantity) and N1 residual were re-read after the commit and remain open. Generic fully-consumed-lot removal and StorageObservation/actionable notices do not sync the separate `ForageLotRecord.quantityKg`, and the letter expiry/lab-field changes do not add `testedRfv` to the inventory lot.

**Profitability caveat:** seed 1 is unprofitable at −478,835¢ and seeds 2–3 are profitable; `PUBLISHED_PROFITABILITY_FLOOR_CENTS = 1` only sets the published-flag threshold and checks run in both directions (`scripts/check-reference-year.ts:13,40-55`). Any benchmark-level finding is therefore PARTIAL, not FIXED, until a persona-specific band exists.

## v3 findings now closed by applied fixes

- **F3** — letter action dispatcher routes `test_forage` to `testForageLot`.
- **N2** (benchmark half only PARTIAL) — seeds 2–3 profitable, seed 1 unprofitable, flags checked bidirectionally; no forage-only 365-day baseline.
- No other v3 `still-open`/`NEW` forage finding changed status; S6a, S7, S8, F1, F2, F4, N1 residual remain open as above.

## Recommended fix order

1. F1 (never silently lose a bale) and S6a (make the lab test reach cash) — highest agent-visible impact.
2. N2 residual — commit a forage-specific full-season reference after calibration.
3. S7/S8 residuals (catalog reconciliation, forecast/cure gating).
4. F2/F4/N1 residual (realism, bookkeeping, seam unification).
