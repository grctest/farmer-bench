# Stage 2 — Agritourism

Agritourism is the one diversified enterprise immediately affordable on seed 1 and payable at call time. Its gates are real and its postings are balanced, but the documented non-crop insurance prerequisite is wired to the wrong state seam, which still blocks the intended path.

## Intended behavior

`lat.md/enterprise-economics.md#Enterprise economics#Diversified enterprises` states that `hostAgritourism` "gates on season and daily headcount, requires an active non-crop policy above 20 heads, pays a standing-scaled gross and books labour in separate balanced postings." `AGRITOURISM_OFFERINGS` publishes price/head, labour minutes/head, `maxHeadsPerDay` and season windows (`src/farmbench/engine/diversified-enterprises.ts:17-60`). `lat.md/tool-catalog.md#Tool catalog#Markets and logistics` registers `offer_agritourism` via `diversificationToolEntries`.

## What works now

- `offer_agritourism` is registered at phase `M/A/E` (`src/farmbench/tools/registry/diversification.ts:23-53`); the fallback schema exposes `offeringId`/`offering_id` and `heads` (`src/farmbench/tools/input-schema-fallbacks.json`).
- **Season and headcount gates are real:** `hostAgritourism` rejects unknown offerings, out-of-range `heads` and out-of-season days (`diversified-enterprises.ts:174-188`). On seed-1 day 1 every offering is `OUT_OF_SEASON`; at day 200 `u_pick` succeeds.
- **Standing-scaled gross and balanced postings are real:** revenue = `pricePerHeadCents × heads × clamp(0.9 + standing/1000, 0.8, 1.2)` (`diversified-enterprises.ts:197-201`); labour cost uses `DIRECT_LABOUR_CENTS_PER_HOUR` (`:202-204`); two balanced ledger postings debit cash/credit `other_income` and debit `custom_work`/credit cash (`:208-233`); `finance.cashCents` is recomputed from `accountBalanceCents` (`:255-258`); neighbour standing is adjusted (`:234-239`). The day-200 probe returned `revenueCents: 51300` for 30 heads and `17118` for 10 heads.
- **DA-2 is FIXED and verified.** `enroll_insurance` now derives APH/price/premium from the RMA catalog and ignores caller overrides (`src/farmbench/tools/registry/insurance.ts:92-128`), so a minimal `{ insuredAcres: 10 }` call produced `premiumCents: 12850`, `premiumDueDay: 227` in the probe. `insuranceBillingNight` skips any non-positive `farmerPaid` (`src/farmbench/engine/finance/insurance-night.ts:29-37`). An isolated probe advanced past day 227 with both a crop and a non-crop policy and survived (cash 6,250,020¢) — no zero-premium Night crash. The regression path is recorded in `agent-readiness/implementation-status.md:84-87`.

## What is broken or missing now

- **DA-1 (Critical, STILL OPEN): the insurance gate reads the wrong seam.** `hostAgritourism` checks `if (heads > 20 && (state.insurance?.policies ?? []).length === 0) return { ok: false, code: 'INSURANCE_REQUIRED' }` (`diversified-enterprises.ts:189-192`). `state.insurance.policies` is the **crop**-policy seam written only by `enroll_insurance` (`insurance.ts:123-128`). The advertised **non-crop** policy is stored in `programsState.applications` under prefix `noncrop_policy:` and `extendedSystems.nonCropInsurance` (`src/farmbench/engine/non-crop-insurance.ts:216-217, 247-285`; `insurance.ts:552-609`) and never touches `insurance.policies`. Isolated seed-1 probe: with only `enroll_non_crop_policy` enrolled, a 30-head `u_pick` call at day 200 returned `INSURANCE_REQUIRED`; after `enroll_insurance`, the identical call returned `OK`. The gate enforces the opposite of its documentation and of `get_profit_levers.requires` (`src/farmbench/engine/profit-opportunities.ts:113-117`).
- **DA-6 (residual): no enabling tool on the rejection.** The failure data in `diversificationToolEntries` is only `{ offeringId }` (`diversification.ts:44-50`); the dispatcher's `enablingTool` enrichment covers only `buy_livestock` and `hire_worker` (`src/farmbench/runner/dispatcher.ts:876-916`). An agent receiving `INSURANCE_REQUIRED` is not told which tool satisfies it.
- **DA-7 (residual): agritourism has no per-day / owner-hour budget.** `MAX_AGRITOURISM_EVENTS = 40` is a lifetime record cap (`diversified-enterprises.ts:123, 193-196`), not a per-season head or owner-hour limit. In the full-year probe, 60-head events succeeded on days 150-189 (40 events) and the remaining 91 in-season calls failed with `RECORD_CAP_EXCEEDED`; nothing prevented the first 40 from landing on a single day, and owner-hour conflict is not consulted (`src/farmbench/engine/ancillary-income.ts:72-79` remains unwired).

## Exact fixes

1. In `diversified-enterprises.ts#hostAgritourism`, replace the crop-policy check with a non-crop seam check, importing `decodeNonCropPolicy`, `policyActive` and `nonCropReEnrolledDay` from `non-crop-insurance.ts`:
   ```ts
   const apps = state.programsState?.applications ?? [];
   const covered = apps
     .map((a) => decodeNonCropPolicy(a))
     .some((p) => p !== null && policyActive(p.renewalDay, clock.day, nonCropReEnrolledDay(apps, p.policyId)));
   if (heads > 20 && !covered) return { ok: false, code: 'INSURANCE_REQUIRED' };
   ```
   If crop cover is genuinely intended instead, change the lat.md text and `PROFIT_OPPORTUNITIES` `requires` to say "crop policy above 20 heads" — but the current docs and lever both say non-crop.
2. Add `enablingTool: 'enroll_non_crop_policy'` to the `INSURANCE_REQUIRED` data in `diversification.ts:50` (and/or generalize the dispatcher enrichment in `dispatcher.ts` to key on this code).
3. Add a per-day head/owner-hour budget (e.g. reuse `ownerHourConflict` with owner availability, or a published `maxHeadsPerDay` daily pool) so 40 events cannot be spammed into one day.
4. Keep the DA-2 fix and its `tier0-ledger-fixes` regression test; do not reintroduce caller-supplied premiums.

**Evidence:** isolated non-crop-only vs crop-policy day-200 probe; full-year event-count probe; `diversified-enterprises.ts:167-265`; `insurance.ts:552-609`; `non-crop-insurance.ts:216-217, 247-285`; `implementation-status.md:84-92`. See [findings-and-fixes.md](findings-and-fixes.md) DA-1, DA-2, DA-6, DA-7.
