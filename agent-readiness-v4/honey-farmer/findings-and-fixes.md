# Findings and fixes — honey farmer (v4)

Severity-ranked with exact file/symbol fixes. Every v3 finding marked `still-open`, `NEW` or `FIXED`-with-residual was re-opened against current source. No probe was run in v4 — claims are "source-verified, runtime not re-probed". v3 IDs retained; **status is v4 status**.

Severity: **Critical** hard-stops a run; **High** breaks a core apiary capability or misleads; **Medium** advisory/self-reported/mispriced economics; **Low** drift/documentation. Status: **FIXED**, **PARTIAL** (sub-item fixed, outcome short — seed 1 unprofitable), **still-open**, **NEW**, **REGRESSED** (none NEW/REGRESSED here).

---

## HF-16 — Critical — still-open — No-delivery pollination settlement fails the invariant

**Evidence.** `src/farmbench/engine/bees.ts:1346-1355` writes `settlementCents = round(feeCentsPerHive × colonyIds.length × POLLINATION_BOOKING_FEE_SHARE)` (constant 0.25 at `:327`) when `fulfilledColonies === 0`. `src/farmbench/engine/state/invariants-livestock.ts#assertApiaryContracts:468-477` still requires `settlementCents === feeCentsPerHive × fulfilledColonies`; for 0 colonies that is 0, so the 25% fee fails. The invariant remains wired into `assertStateInvariants` (`src/farmbench/engine/state/invariants.ts:119`). Source-verified, runtime not re-probed.
**Exact fix.** Add `settlementKind: 'delivery' | 'booking'` to the contract type (`bees.ts`), set it at settlement, and in `assertApiaryContracts` expect the booking-fee formula for `fulfilledColonies === 0` and mirror the engine's `feeFactor` for deliveries. Regression: accept 1-hive contract, advance to day 240 with no field, assert `status:'settled'`, booking fee posted, no throw.

## HF-17 — Medium — still-open — Honey grade applied twice at sale

**Evidence.** Harvest values the lot with a grade multiplier (`src/farmbench/tools/livestock/registry-apiary-harvest.ts`), then `src/farmbench/tools/livestock/registry-livestock-sales.ts#honeyQualityMultiplier:145` and the `productQualityMultiplier` at `:334` apply colony × lot grade again (clamp floor 0.25), so processing honey is over-discounted and revenue disagrees with lot book value. **Exact fix.** One owner of the multiplier: value at base at harvest and apply `gradeMultiplier` once at sale, or sell at `lot.valueCents` and drop both honey multipliers; test `revenueCents ≈ lot.valueCents`.

## HF-7 — High — still-open — Watering is a functional no-op

**Evidence.** `manageBeesWater` writes `waterL`, but `src/farmbench/engine/bees.ts` references `waterL` only in the type (`:62`); winter consumption uses `honeyKg`/`syrupReserveKg`. **Exact fix.** Consume `waterL` in `createApiarySystem` (`bees.ts:726`) as a per-tick reserve with health/nectar penalty when empty, and publish it in `ApiaryObservation`.

## HF-4 — High — still-open (partial) — Calibration partly wired

**Fixed now:** `apiaryWinterSurvivors` is consumed at `src/farmbench/engine/bees.ts:1221`; `calibratedPollinationFeeCentsPerHive()` prices offers at `src/farmbench/tools/livestock/registry-apiary-contracts.ts:82`; bloom calendar drives alerts/`inBloom`. **Open:** `surplusHoneyRevenueCentsPerHive` (`src/farmbench/engine/calibrated-livestock.ts:297`) has no consumer, and bloom does not gate nectar. **Fix:** wire surplus revenue into `get_apiary_quality` as a band and gate nectar on the bloom calendar, or drop the "calibrated values live" claim.

## HF-6 / HF-8 / HF-9 / HF-10 — still-open (partial) — Advisory/override seams

- **HF-6:** `accept_contract` still has no `fieldId`; no-delivery path is HF-16. **Fix:** add `fieldId` and default `planHiveMove.forageTarget`.
- **HF-8:** `grade`/`forage` read-only; `extraction` mutates only with `quantityKg`. **Fix:** mark read-only or persist dated records; document `quantityKg`.
- **HF-9:** oversupply `discountCents` advisory (`src/farmbench/engine/bees.ts#resolveHoneyOversupply:356`). **Fix:** persist on lot and post at sale.
- **HF-10:** `manageBeesStanding` still accepts caller counters that overwrite derived standing. **Fix:** remove override or make it advisory-only.

## HF-19 — Low — still-open — `manage_bees` description omits routed actions

**Evidence.** `src/farmbench/tools/livestock/apiary.ts` description lists inspect/establish/place/split/feed/treat/requeen/harvest/offers/accept_contract but not water, reposition, grade, extraction, storage, forage, standing, `plan_move`, `stand_upkeep`. **Fix.** Enumerate all routed actions and note `quantityKg` mutating extraction and derived standing.

## HF-18 — Low — FIXED — Treatment guard is state-aware

**Evidence.** `src/farmbench/tools/livestock/bees.ts` now resolves `state.apiary` by `colonyId` (or first honey-bearing colony), reports live mite/honey/withdrawal state and keeps `supersOn` only as a preview override. **Fix:** none.

## HF-15 — High — PARTIAL — Benchmark profitability flags verified; seed 1 unprofitable

**Evidence.** `docs/reference/scripted-year-baseline.json` seed 1/2/3 profits −478,835 / +945,707 / +1,469,650 cents (2/3 profitable, seed 1 `profitable: false`). `scripts/check-reference-year.ts#PUBLISHED_PROFITABILITY_FLOOR_CENTS:13` = 1 now only defines the published-flag threshold; `:40-55` fails closed when a published flag disagrees with recomputed profit in either direction, not because a seed is unprofitable. `lat.md/validity-evidence.md` and `README.md:3` record seed 1 unprofitable and seeds 2–3 profitable with bidirectional flag checks. Apiary-pure season not re-probed and no apiary band exists — the reason for PARTIAL.

## Fixed paths preserved

HF-1 fallback schemas (`src/farmbench/tools/input-schema-fallbacks.ts#COMMON_TOOL_ARG_KEYS`); HF-2 stand-plan gate (`src/farmbench/tools/livestock/registry-apiary-upkeep.ts`); HF-3 `uniqueNoticeId:149`; HF-5 `Observation.apiary`/`apiaryAlerts` (`bees.ts:611`); HF-11 `apiaryQuality`/scoped `inspect`; HF-12 `channel` in schema; HF-13 shared `apiaryPlacementFactor`; HF-14 `opportunityRelevance` ranks `bees` first.

## v3 findings now closed or downgraded by applied fixes

- **HF-18** — state-aware treatment guard in `tools/livestock/bees.ts`.
- **HF-15 (publication half only)** — bidirectional flag checks and corrected `lat.md/validity-evidence.md`/`README.md:3`; the finding stays **PARTIAL** because seed 1 remains unprofitable and no apiary band exists.
- **HF-4 (partial)** — winter survivors (`bees.ts:1221`) and calibrated pollination fee (`registry-apiary-contracts.ts:82`) now live; surplus-honey half still open.
- No other v3 still-open apiary finding was closed.

## Recommended fix order

1. **HF-16** — reconcile pollination settlement with `assertApiaryContracts` (single most important blocker).
2. HF-17 → HF-7 → HF-4 residual → HF-6/HF-8/HF-9/HF-10 → HF-19.
3. Preserve all FIXED paths with regressions; do not reintroduce the duplicate-notice, stand-plan or self-reported-standing defects.
