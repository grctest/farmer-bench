# Findings and fixes — welfare-premium farmer (v4)

Severity-ranked, v3 IDs retained. Every v3 finding was re-opened against current source; v1/v2/v3 proposed fixes were consulted and re-verified. Status is v4 status. Runtime limit: source- and regression-test-verified; no new fixed-seed probe was run ("source-verified, runtime not re-probed").

Severity: **High** = core premium mechanism broken; **Medium** = partial/inconsistent premium; **Low** = advisory/documentation. Status: **FIXED** = closed by applied post-v3 work; **PARTIAL** = publication/sub-item closed but headline goal unmet; **still-open** = re-confirmed present; **NEW**/**REGRESSED** = none in this batch.

---

## WP-01 — High — FIXED — Housing-kind bands now feed the welfare score

**Current evidence.** `herdWelfare` resolves `state.housings` by `herd.housingId` and consumes `HOUSING_GUIDE_MATRIX[housingKind].welfareHousingPoints` (`src/farmbench/engine/livestock-welfare.ts:98-106`), falling back to the purchase-time `herd.housing === 'range'` flag only when no housing record exists (`:102-105`). `ranging` is now `housingScore >= 20` (`:107`), so moving a confined herd to a high-band housing raises both housing points and the `ranging` health branch. The v3 fix proposal is fully landed. **Fix:** none; preserve with a move-to-pasture metamorphic test.

## WP-02 — High — still-open (partial) — Ledger tasks still do not refill reserves

**Current evidence.** `careStatus` now appends `feed_reserve_empty`/`water_reserve_empty` reasons so a starving ledger-less herd is visible (`src/farmbench/engine/care.ts:240-249`). But the comment at `:242-243` is explicit: "penalties and `neglected` stay ledger-scoped", and `recordCareTask` still writes only timestamps, `recentTasks` and `healthDelta` (`care.ts:273-335`). Feed/water reserves remain credited only by the dedicated livestock feed/water handlers. Source-verified, runtime not re-probed.

**Exact fix.** Reuse the reserve-crediting logic inside `husbandry_task action=feed/water` so a daily care task holds `feedReserveKg`/`waterReserveL` above zero; optionally set `neglected` when `reasons` contains a reserve-empty reason. Verify with a 10-day daily-feed probe that `healthScore` stays at 20.

## WP-03 — Medium — still-open — `send_to_processing` bypasses the full transport model

**Current evidence.** The handler still reads only `transportCondition` and applies a flat careful/poor/standard multiplier (`src/farmbench/tools/registry/markets.ts:1048-1070`), without `transportWelfare`, journey hours, shrink, mortality or `DELIVERY_WELFARE_FLOOR`. The parallel `manage_livestock processor_delivery` path *does* call `transportWelfare` with hours and records `welfareDelta`/violations (`src/farmbench/tools/registry/animal-care.ts:715-799`), so the two sale paths have not converged.

**Exact fix.** Route `send_to_processing` through `transportWelfare({condition,hours,...})` and apply `payoutMultiplier`, shrink, mortality and a sub-floor rejection consistent with `processorDeliveryAcceptance` (`engine/livestock-processing.ts:345`).

## WP-04 — Medium — FIXED (residual) — Premium constants mostly single-sourced

**Current evidence.** `src/farmbench/engine/livestock-processing.ts:13-14` imports `WELFARE_MINIMUM_STANDARD` and `welfarePremiumMultiplier`; `DELIVERY_WELFARE_FLOOR = WELFARE_MINIMUM_STANDARD` (`:32`) and the payout uses the canonical multiplier (`:372`). **Residual:** `src/farmbench/engine/livestock-health.ts:269` still declares `PROCESSOR_WELFARE_MINIMUM = 50` locally. **Fix (if needed):** import the canonical constant there too; add a metamorphic multiplier test.

## WP-05 — Medium — still-open — Duty coverage still has no caller

**Current evidence.** `careDutyCoverage` exists at `src/farmbench/engine/care.ts:359` but a whole-tree search finds no caller outside its definition and no tool exposes it. Duty coverage remains invisible to the agent. **Fix:** surface it in `get_welfare_report`/`get_herd_status` and add duty ids to feed/water/bedding/shear task specs.

## WP-06 — Medium — PARTIAL — Published flags verified; seed 1 unprofitable

**Current evidence.** `docs/reference/scripted-year-baseline.json:16-44` records seed 1 at −478,835¢ (`profitable:false`, UNPROFITABLE) and seeds 2–3 at +945,707¢ / +1,469,650¢ (`profitable:true`) — 2/3 profitable. `scripts/check-reference-year.ts:13,40-55` keeps `PUBLISHED_PROFITABILITY_FLOOR_CENTS = 1` only as the threshold for the published flag and fails closed both ways when a published flag disagrees with recomputed profit; an honestly flagged unprofitable seed 1 is allowed. `lat.md/validity-evidence.md` now records seed 1 unprofitable and seeds 2–3 profitable with bidirectional flag checks. **Caveat:** seed 1 remains unprofitable, no welfare-premium band exists, and the ~6.9% attainable premium ceiling (component maxima sum to 95) is unchanged. **Fix:** none local; calibrate fixed costs/yields from external data before asserting a higher floor.

## WP-07 — Low — still-open — Welfare not in observation

**Current evidence.** `HerdCareObservation` (`src/farmbench/engine/observe.ts:312`) publishes due reasons/neglect; the only disease-related herd field in the observation views is `quarantined` (`observe-views.ts:1605`). No score, band, premium multiplier or premium eligibility is published, so the agent must call `get_welfare_report` explicitly. **Fix:** add welfare fields and low-health/empty-reserve herds to `buildObservation`.

## WP-08 — Low — still-open — Processor-pickup welfare is a health proxy

**Current evidence.** `processorPickupOutcome` is still fed the average `healthPct` of the species herds (`src/farmbench/engine/livestock.ts:555-563,564-571`), not `herdWelfare(...).score`. **Fix:** pass the welfare index instead.

## WP-09 — Low — still-open — Stale dead-code comment

**Current evidence.** `src/farmbench/engine/housing-grazing.ts:2-7` still claims stocking/grazing functions have "no tick/tool callers" and "no parcel carries pasture acres". Current code wires stocking in the tick and an AUM grazing lease materialises a grazable field (verified by the shipped v3 regression suite). **Fix:** update the comment, retaining only the genuine hay/silage caveat.

---

## v3 findings now closed by applied fixes

- **WP-01** (High) — housingId-based welfare bands and `ranging` gate.
- **WP-04** (Medium) — canonical premium/floor constants in the processing path (minor residual in `livestock-health.ts`).
- Partial: **WP-06** (Medium) — publication half only: published flags verified bidirectionally, but seed 1 remains unprofitable and no welfare band exists.

## Re-scan after the later landed change set

Re-checked every still-open finding against the subsequent commit (lien guards, automation/power, labor/payroll, spatial, storage, information and core changes). **No additional welfare finding was demonstrably closed**: `recordCareTask` still credits only timestamps/`healthDelta` and not feed/water reserves (`engine/care.ts:273-335`); `send_to_processing` still uses the condition-only flat multiplier (`tools/registry/markets.ts:1048-1070`); `careDutyCoverage` still has no caller (`engine/care.ts:359`); observation still has no welfare band/premium (`engine/observe.ts:312`); processor pickup still averages `healthPct` (`engine/livestock.ts:555-563`); and the stale `housing-grazing.ts:2-7` comment survives. New caveat: the profitability finding is now PARTIAL, not FIXED — publication is truthful but seed 1 is unprofitable.

## Recommended fix order

1. WP-02 — a current ledger that still permits starvation is the remaining core-premium blocker.
2. WP-03 — transport parity across both sale paths.
3. WP-05/WP-07/WP-08 — observability and duty coverage.
4. WP-09 — documentation hygiene. Preserve all FIXED paths with their regressions.
