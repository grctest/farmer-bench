# Stage 5 - Outcome

Does a fixed-seed year show one real cash posting while an unfiled or duplicate notice pays nothing?

## The settlement chain

1. `src/farmbench/tools/registry/insurance.ts#claim_prevented_planting` schedules `{ kind: 'prevented_planting_payment', dueDay: today, dueYearIndex: thisYear, amountCents: indemnity, productId: crop, quantity: acres }` (lines 889-898).
2. `src/farmbench/engine/finance/lending-night.ts#settlementSweepsNight` line 113 calls `src/farmbench/engine/insurance-engine.ts#settleDuePreventedPlanting` first in the Night sweep, inside the composer ordered by `src/farmbench/engine/finance-system.ts#createFinanceSystem` (line 183).
3. `settleDuePreventedPlanting` selects due items for today, drops duplicates and unbacked/planted claims with notices, and otherwise posts a balanced `cash` debit / `other_income` credit through `src/farmbench/engine/ledger.ts#postLedgerEntry`, recomputes `finance.cashCents` from the ledger, removes the item and emits `PREVENTED_PLANTING_PAID` (lines 654-800).

## What works

- **Real settlement, not a notice-only result.** The posting is a genuine balanced ledger entry and cash is re-derived from the ledger. The existing Night-wiring test (`tests/unit/engine/insurance-night-wiring.test.ts`, not run here) asserts the `other_income` delta equals the item amount.
- **Unfiled pays nothing.** Without a claim there is no scheduled item, so settlement is a strict no-op returning the same state reference (line 665).
- **Duplicate pays nothing.** A second pass with the same paid key removes the item and appends `PREVENTED_PLANTING_DUPLICATE` with no ledger entry.
- **A claim with no persisted acre marker or with a since-planted/harvested crop is dropped with a notice** (`PREVENTED_PLANTING_CLAIM_MISSING` / `PREVENTED_PLANTING_ACRES_PLANTED`), not paid.
- **The money path is deterministic.** `settleDuePreventedPlanting` contains no RNG draw; the only stochastic ingredient is whether an eligible event exists, and `src/farmbench/tools/registry/events.ts#arm_disaster_campaign` lets an agent stage any catalog event on a future day for free via `src/farmbench/engine/events.ts#armCatalogEvent`. A `--seed 1` run therefore does not depend on weather luck for this loop: the agent can arm a flood, file, enroll and claim. No runtime probe was executed in this audit (operator compute constraint); this is the source-verified reading of the chain.

## What is broken or missing for an AI agent

### S5-1 - The acreage multiplier is caller-asserted, so the indemnity is unbounded (Critical)

The per-acre guarantee is authority-bound (Stage 2), but the number of acres is not:

- `src/farmbench/tools/registry/finance.ts#file_acreage_report` reads `filedAcres` from the caller (lines 1943-1947) with only a finite/positive check and writes it into `programsState.applications` (lines 2048-2052). Nothing compares it with owned/leased acres, field acres, or a planted-acre spot check. `src/farmbench/engine/programs.ts#acreageSpotCheck` exists for FSA payment readouts but no insurance path calls it.
- `src/farmbench/tools/registry/insurance.ts#enroll_insurance` reads `insuredAcres` from the caller (lines 320-327) with only a finite/non-negative check. `policy.fields` is stored but never validated or used.
- `claim_prevented_planting` caps only against `report.filedAcres` and `policy.insuredAcres` (lines 794-804), both caller-controlled, then pays `acres × guarantee × factor` (lines 824-830).
- `settleDuePreventedPlanting` posts `item.amountCents` (line 747) and only checks that the acre marker is positive (lines 706-715); it never reconciles the amount to physical acres.

Worked example with the real constants: 1,000 fabricated corn acres at 80% coverage yield a per-acre guarantee of `205 × 0.8 × 462 = 75,768 c` and a prevented-planting indemnity of `75,768 × 0.55 = 41,672 c/ac`, i.e. **41,672,000 c ($416,720)** against a billed premium of 668,000 c ($6,680) and $100,000 of starting capital. A 10,000-acre report yields $4.17M. Even an honest 40-acre lease pays $16,669 for a $267 premium.

**Fix:** derive `filedAcres` from persisted fields/stands (or enforce `acreageSpotCheck` against physical acres with the published tolerance) in `file_acreage_report`; cap `insuredAcres` at the eligible acreage in `enroll_insurance` and reject unowned/unleased field ids; re-check the filed report and policy against physical acres in `claim_prevented_planting` and again in `settleDuePreventedPlanting`.

### S5-2 - Same-night payout is never reconciled against later planting or harvest (High)

`claim_prevented_planting` schedules the payment for the filing day (lines 891-892), and `settlementSweepsNight` pays it that Night (lending-night line 113). `preventedPlantingAcresBlock` is evaluated at filing (insurance registry line 806) and in the same Night's settlement (insurance-engine line 701). After the payment, nothing stops the agent from planting the same ground: the `pp_acres:` marker is not read by planting, harvest, or the year-end crop indemnity. The agent can collect the prevented-planting indemnity and then harvest a normal crop (and a crop-loss indemnity) from the same acres.

This makes the documentation's claim ("a stand or harvest recorded after filing drops the item", `information-programs#Insurance`) true only within the same day. The unit test that covers it (`tests/unit/engine/enh-prevented-planting.test.ts#drops a scheduled claim whose acres are planted before settlement`, not run here) plants in the same tick, so the season-long case is untested.

**Fix:** defer settlement to the end of the planting window (or year end), re-run the unplanted-acre gate there, and make `pp_acres:` an encumbrance checked by plant/harvest tools; if later planting is allowed, claw the indemnity back from the crop indemnity and NAV.

### S5-3 - Duplicate crop policies multiply the year-end indemnity (High)

`enroll_insurance` only refuses a duplicate `policyId` (lines 349-359); there is no one-policy-per-crop-year, per-field, or overlapping-fields check. `insuranceSettlementNight` settles each policy independently against the same harvested bushels and planted acres (`src/farmbench/engine/finance/insurance-night.ts`, lines 192-317, 418-444), and the fraud audit compares `insuredAcres` with planted acres per policy only (lines 241-308). Ten policies on the same 100 acres each pay the full shortfall indemnity. Prevented-planting acres are protected by the shared crop-year pool, but crop indemnity is not.

**Fix:** enforce one active crop policy per crop-year (or one per field with disjoint field sets), and cap the aggregate crop indemnity for a crop-year by the measured shortfall on the aggregate planted acres.

### S5-4 - The unplanted-acre gate is farm-wide by crop, so it both over-blocks and under-blocks (Medium)

`src/farmbench/engine/insurance-engine.ts#preventedPlantingAcresBlock` (lines 628-651) sums `field.acres` for every field whose `cropStand.cropId === crop`, ignoring `policy.fields`, the policy's insured acres, and `cropStand.plantingYear`.

- Over-block: a farm with any corn stand anywhere cannot claim prevented planting for a different unplanted insured field, even though the policy names specific fields and RMA works per acreage.
- Under-block: a field planted to a *different* crop (e.g. soybeans) is invisible to the check, so the agent can claim corn prevented planting on ground that is already cropped.
- Carry-over stands: last year's stand still blocks this year's claim because `plantingYear` is not compared.

**Fix:** resolve the claimed acres to the policy's fields, refuse if any crop (not just the same crop) occupies them in the claim year, and ignore stands from prior years.

### S5-5 - Settlement trusts the scheduled amount instead of re-deriving it (Medium)

`settleDuePreventedPlanting` pays `item.amountCents` and uses `persistedAcres` only as a `> 0` flag (lines 706-747). The policy guarantee, coverage level and factor are never re-read at settlement, so a policy change between filing and settlement (renewal, cancellation, a different policy with the same id) cannot be reconciled against the claim, and any malformed/legacy item with a positive acre marker pays whatever amount it carries.

**Fix:** persist the claim record with `policyId`, `eventInstanceId`, `yearIndex`, `acres`, `guaranteeCentsPerAcre` and `factor`, and recompute `amountCents` from the persisted policy at settlement, refusing on mismatch.

### S5-6 - Early corn cannot claim prevented planting (Medium)

`file_acreage_report` normalizes its crop through `src/farmbench/engine/programs.ts#fsaCropKey` → `src/farmbench/engine/markets.ts#marketCrop`, which maps `corn_early` to `corn` (markets.ts lines 770-774). `claim_prevented_planting` looks up the report with the raw RMA id `'corn_early'` (`filedAcreageFor(..., crop)`, insurance registry line 782). The report can never match, so a `corn_early` policy always returns `ACREAGE_REPORT_MISSING`. `claimDocumentsFiledForCrop` does normalize (`marketCrop(cropId)`), so the crop-loss path and the prevented-planting path disagree about the same filed report.

**Fix:** normalize the crop with `marketCrop`/`fsaCropKey` in `claim_prevented_planting` (and in the acre-pool keys) exactly as `file_acreage_report` and `claimDocumentsFiledForCrop` do.

### S5-7 - Staging the qualifying event is free and fully agent-controlled (Medium)

`arm_disaster_campaign` with an `eventId` calls `armCatalogEvent` and returns before any retainer posting (`src/farmbench/tools/registry/events.ts`, lines 266-303), so an agent can place an eligible flood/drought/frost/... on a chosen future day at no cost. Combined with S5-1, the whole payout is agent-triggered rather than weather-driven. This is good for reproducibility and bad for integrity.

**Fix:** charge the published retainer for event-only arming, or exclude manually armed events from prevented-planting eligibility (record `armedByAgent` on the event and require a naturally rolled event for the claim).

### S5-8 - A missed settlement day is never caught up (Low)

The due filter requires `item.dueDay === clock.day` and the same year (lines 660-663). If the item is not swept that Night (a crashed/restored session, a skipped day, or a day advanced by a path that does not run the finance composer), it can never be paid. The paid/claim keys would make a catch-up safe.

**Fix:** select `dueYearIndex < current` or (`=== current` and `dueDay <= clock.day`), and rely on the existing paid key for idempotency.

### S5-9 - Prevented-planting settlement lives in the lending tail, not the insurance pass (Low)

`lat.md/finance-night.md#Insurance and payroll` describes `insuranceSettlementNight` as the indemnity settler, but the prevented-planting payment is settled by `settlementSweepsNight` in `src/farmbench/engine/finance/lending-night.ts`. It works, but the documented ownership is wrong and an agent reading the insurance subsystem would not find it.

**Fix:** move the call into `insuranceSettlementNight` (or document the sweep in `finance-night#Insurance and payroll` and the lending section) and keep one owner for insurance settlement.

## Verdict for this stage

The *shape* of the outcome is right: one real, balanced cash posting, nothing for an unfiled claim, a notice instead of cash for a duplicate. The *magnitude* is not authority-bound: caller acreage sets it, the same-night payout is never revisited, and duplicate policies can multiply the crop side. Under the lens's own test - "whether the coverage maths is authority-bound and cannot be inflated by the caller" - the answer for the per-acre rate is yes and for the settled indemnity is no.
