# Stage 7 — Cancellation consistency

**Question:** Cancel a booking from each enterprise — is the same penalty rate applied to both?

**Answer:** **Yes, by construction.** All settlement paths derive the forfeiture from one constant and one helper keyed on the locked cost; there is no per-enterprise or per-field penalty override. Two caveats (F7 public-helper basis, and rate-dependent absolute amount) are below.

## Design intent

`lat.md/machinery-labor.md#Contractor capacity` (87): `CONTRACTOR_CANCELLATION_PCT` is 0.25, forfeited on a locked booking cancelled before use. `lat.md/finance-night.md:55`: a booking that lapses "with a 25% forfeiture and a 3-point standing loss".

## What works

- **One constant, one rule.** `CONTRACTOR_CANCELLATION_PCT = 0.25` (`contractor-capacity.ts:123`). `cancellationPenaltyCents(rate, crewDays)` (480–491) rounds `rate * crewDays * 0.25`; `cancellationPenaltyFromCostCents(lockedCost)` (496–500) calls it with `crewDays = 1`, so the live forfeiture is `round(lockedCost * 0.25)`. Alias `contractorCancellationPenaltyCents` (494).
- **Every live cancellation/lapse path uses the same helper:**
  - Explicit tool `cancel_contractor_booking` (`tools/registry/machinery.ts:1983–2037`): finds the `contractor_booking` item, computes `penaltyCents = cancellationPenaltyFromCostCents(lockedCostCents)` at 2006, checks cash (2007–2016), settles the forfeiture (2017), returns `penaltyCents` and `cancellationPct` (2031–2032).
  - Night lapse/expiry/missed-window (`coop-system.ts#settleBookingForfeiture`, 740–816): `contractorBookingCancellationCents` (729–733) → same helper; posts `contractor_expense`/`cash` or an uncovered obligation, removes the item, adds a `CONTRACTOR_BOOKING_FORFEITED` notice, and applies -3 contractor standing. Called for expired (1166), missed window (1194), untrafficable (1274), and other deferred cases (1364).
  - Booking response and notices: `hire-contractor.ts:708–710`, `machinery.ts:1976`, `observe-views.ts:5493`, `observe-alerts.ts:2909/2934/2965` — all use the same locked-cost helper, and notices state "25%".
- **Caller cannot change the term.** `hire-contractor.ts:470–485` rejects any `cancellationPct` that is not `CONTRACTOR_CANCELLATION_PCT`; the booking item stores the locked cost and rate, not a caller penalty.
- **Enterprise-neutral:** a booking carries `productId: service` and `supplierId: fieldId` (`hire-contractor.ts:641–673`); the penalty function takes only `amountCents` and ignores both. Cancelling enterprise A's booking and enterprise B's booking with the same locked cost pays the same `round(cost * 0.25)`.

**Live caller chain (uniform penalty):**
`cancel_contractor_booking` (`registry.ts:189` → `machineryToolEntries` → `machinery.ts:1986`) → `cancellationPenaltyFromCostCents` (`contractor-capacity.ts:496`) → `cancellationPenaltyCents` (`contractor-capacity.ts:480`) → `CONTRACTOR_CANCELLATION_PCT` (`contractor-capacity.ts:123`); Night branch: `labor-system.ts#runNightDomainPasses` → `settleDueContractorBookings` (`coop-system.ts:1138`) → `settleBookingForfeiture` (`coop-system.ts:740`) → `contractorBookingCancellationCents` (`coop-system.ts:729`) → the same helper.

## What is broken or missing for the agent

- **F7 (LOW) — two published penalty bases disagree.** `cancellationPenaltyCents(rateCents, crewDays)` (`contractor-capacity.ts:480–491`, exported in `public/engine.ts:347` and `api-manifest.json:367`) computes `rate * crewDays * 0.25`. Settlement computes `lockedCost * 0.25` with `lockedCost = ratePerAcre * acres` and `crewDays = ceil(acres/10)` (`hire-contractor.ts:501/715`, `613`, `777`). Unless acreage is a multiple of 10 with a matching rate, the two figures differ. An agent deriving the expected forfeiture from the public helper gets a different number than the tool returns. Fix: make one canonical helper keyed on locked cost and mark the rate-based signature as documentational only.
- **Rate-dependent absolute amount (not an inconsistency):** the 25% *rate* is uniform, but the absolute forfeiture equals 25% of each booking's locked cost, which depends on the remaining capacity and reputation at that booking's time (`contractorQuotedRateCents` at `contractor-capacity.ts:213–218`). Two enterprises booking the same service at different times or weeks pay different absolute amounts at the same 25% rate. This matches the published rule; surface it in docs so agents do not expect identical cents.

## How to fix

- F7: in `public/engine.ts` / `api-manifest.json`, expose `contractorBookingCancellationCents(lockedCostCents)` as the canonical agent-facing helper and deprecate or precisely document the `(rateCents, crewDays)` signature.
- Add a line to `lat.md/machinery-labor.md#Contractor capacity` clarifying that the uniform 25% applies to each booking's state-derived locked cost, so equal rates/acres yield equal penalties.
