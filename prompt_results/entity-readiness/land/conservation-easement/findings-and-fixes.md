# Findings and fixes — conservation easement

Ranking: Critical 0, High 0, Medium 1, Low 1. Source-only; every finding **source-verified**; none runtime-probed. No source, test, catalog, config or `lat.md/` file modified.

## Open findings

### C-02 — Partial-acre enrollment scales crop development rather than strictly excluding enrolled acres [Medium]

- **Evidence (source-verified):** `cropFullyCommittedForField` (`agronomy.ts:742-748`) skips crop development only when `croppingAcresForLandEnterprise(field) <= 0`. Before that, `agronomy.ts:737` multiplies the crop-development factor by `Math.min(1, croppingAcresForLandEnterprise(field) / field.acres)`, so an enrollment of, say, half a field still develops a half-size stand on the whole field rather than removing those acres from the planting and harvest path. `croppingAcresForLandEnterprise` (`land-enterprises.ts:24-29`) is a `max(0, acres − enrolledAcres)` scalar, and no plant/harvest tool consumes it as a hard exclusion. The prompt's stage-2 requirement ("excludes enrolled acres from every planting and harvest path, not just from one report") is only met for fully committed fields.
- **Exact fix:** In `agronomy.ts`, scope per-field crop development (and the plant/harvest fan-out) to the unenrolled acreage — e.g. carry `croppingAcresForLandEnterprise(field)` as the stand's acreage and gate any plant/harvest order whose requested acres exceed it — instead of a blanket development multiplier.
- **Symbol targets:** `engine/agronomy.ts:737`/`#cropFullyCommittedForField`/`:821`/`:1538`; `engine/land-enterprises.ts#croppingAcresForLandEnterprise`; `engine/zone-fanout.ts` plant/harvest fan-out.
- **Positive regression scenario:** A field with 50% of acres enrolled plants and harvests only on the remaining 50%; NAV counts only the contracted annual payment and the croppable acreage.
- **Negative regression scenario:** A work order asking to plant the enrolled acres is rejected with a specific code and no state mutation.

### C-01 — Annual payment is booked at enrollment, not on a documented annual payout day [Low]

- **Evidence (source-verified):** `enrollLandEnterprise` (`land-enterprises.ts:189-205`) posts the full `annualPaymentCents` to `gov_payments` / `cash` synchronously when the tool is invoked, using `Math.round(acres × profile.annualPaymentCentsPerAcre)`. `advanceLandEnterpriseNight` (`:420-508`) handles duty breach and expiry only; it never posts a scheduled annual payment on a documented day. `publishedLandEnterpriseBands` (`:53-71`) publishes rate, duty day and clawback but no payment day. This is consistent with `lat.md/land-water.md:83-85` ("books the payment" at enrollment), so it is doc-consistent drift from the prompt's "posts once on the documented day" expectation, not a money mint.
- **Exact fix:** Either add a published `paymentDueDay` to `LAND_ENTERPRISES` and post the annual amount once in `advanceLandEnterpriseNight` on that day (with an idempotency stamp), or document enrollment-time booking as the authoritative settlement in `lat.md/land-water.md` and the audit prompt.
- **Symbol targets:** `engine/land-enterprises.ts#LAND_ENTERPRISES`/`#enrollLandEnterprise`/`#advanceLandEnterpriseNight`/`#publishedLandEnterpriseBands`; `lat.md/land-water.md#Reconsidered land enterprises`.
- **Positive regression scenario:** Enrolling on day 200 posts no cash until the published payout day, then posts exactly once and survives the year boundary.
- **Negative regression scenario:** A second Night pass on the payout day posts no second credit; an expired enrollment cannot be paid again.

## Now-fixed / verified-present items (all source-verified)

- `LAND_ENTERPRISES.conservation_easement`: 6,500¢/acre, `restrictsCropping: true`, `dutyDueDay: 120`, `accountId: 'gov_payments'` (`land-enterprises.ts:33-41`).
- Duplicate same-year enrollment rejects `PRECONDITION_FAILED`; `enrolledAcres > field.acres` rejects `VALIDATION_ERROR` (`:144-167`).
- Unique id `LAND-${kind}-${yearIndex}-${n+1}`; one ledger posting; `enterpriseUse`/`enrolledAcres` set (`:171-243`).
- Duty breach claws back the published share once and is non-destructive; expired enrollments free the field (`sweepExpiredLandEnterprises:248-284`, `advanceLandEnterpriseNight:420-508`, live via `events.ts:864`).
- `terminateLandEnterprise` restores acres and debits `EARLY_EXIT_CLAWBACK_SHARE = 0.2` once (`:287-352`).
- `landEnterpriseNavBucket` is summed in `computeNav` (`scoring.ts:31,596`).

No runtime path was probed; all classifications are **source-verified** unless noted **committed-artifact** for doc values.
