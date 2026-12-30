# Stage 4 — Dedupe

Does `preventedPlantingClaimKey` allow one indemnity per policy, event and year across
a multi-day event, and do the surrounding acreage keys stop a second event from stacking?

## Docs anchor

- `lat.md/enterprise-economics.md#Upkeep, insurance, and lending` — "`preventedPlantingClaimKey`
  dedupes one indemnity per policy/event/year so a multi-day event cannot pay repeatedly";
  claimed acres are encumbered by `preventedPlantingEncumbranceAcresForCrop`, which the planting
  and harvest work-order gates read.
- `lat.md/scheduler.md#Work scheduling` — the insurance tool derives report dates, dedupes notices
  and consumes one prevented-planting marker per policy/event/year.

## Source authority

- `src/farmbench/engine/insurance-engine.ts#preventedPlantingClaimKey`,
  `#preventedPlantingDedupeKey`, `#preventedPlantingPaidKey`,
  `#preventedPlantingAcresKey`, `#preventedPlantingCumulativeKey`,
  `#preventedPlantingPolicyAcresKey`, `#preventedPlantingEncumbranceAcresForCrop`,
  `#settleDuePreventedPlanting`.
- `src/farmbench/tools/registry/insurance.ts#insuranceToolEntries` — `claim_prevented_planting`.
- `src/farmbench/tools/registry-work-order-planting.ts#*` (around line 737) and
  `registry-work-order-harvest.ts#*` (around line 221) — the encumbrance gates.
- `src/farmbench/engine/finance/lending-night.ts#settlementSweepsNight` — calls
  `settleDuePreventedPlanting`.

## What works — runtime-probed (`seed 1`)

- Filing a `drought` claim on day 41 sets `pp_claim:POL-1:drought:0 = 1`, `pp_acres:POL-1-drought-0 = 20`,
  `pp_claimed:corn:0 = 20`, `pp_policy:POL-1:0 = 20`, schedules `PP-POL-1-drought-0-41` for day 93, and
  returns `indemnityCents: 833448`.
- Re-filing the same event on day 42 (still inside the multi-day event) returns `ALREADY_FILED` —
  the claim key blocks it.
- A second, different event that is not active returns `UNLINKED_EVENT`.
- Cumulative caps (`filedAcres - claimedAcres`, `insuredAcres - policyClaimedAcres`,
  `farmEligibleAcres - claimedAcres`, field-authority acres) stop one policy from stacking two
  events above its insured ground (`remainingAcres`).
- At settlement a crafted duplicate scheduled item for the same policy/event/year is dropped with
  `PREVENTED_PLANTING_DUPLICATE` and posts no cash (`deltaCents: 0`), because
  `pp_paid:<dedupeKey>` is stamped when the first indemnity is paid.
- The encumbrance blocks planting and harvesting the same crop for the year
  (`PRECONDITION_FAILED` with `encumberedAcres`).

## What is broken or missing

1. **Settlement-time indemnity recompute is dead for default policy ids.**
   `settleDuePreventedPlanting` recovers the policy id with `dedupeKey.split('-')[0]`; auto ids are
   `POL-<n>`, so the parsed id is `POL`, no policy matches, and the recompute branch never runs —
   the scheduled `amountCents` is trusted as-is. Punctuation: `dedupeKey = "POL-1-drought-0"` →
   `split('-')[0] = "POL"`. (finding F4, Low-Medium)
2. **The claim tool's event window is inclusive on both ends** (`ticks >= startTick && ticks <=
   expiresAtTick`) while `isEventActive` uses `tick < expiresAtTick`. On the expiry tick the claim
   can be filed against an event that `get_events` reports as expired.
3. **Dedupe key parsing is brittle.** `preventedPlantingDedupeKey` accepts any item id with ≥5
   dash-separated parts ending in `<day>` `<year>`; it does not verify the shape back to the
   `PP-...` builder. Only engine-written items use it, so this is defense-in-depth, not a hole.
4. **The `pp_paid` marker is keyed by `dedupeKey` (policy-event-year), not by the item id**, so a
   legitimate second event on the same policy is allowed to pay (correct) but the marker cannot
   distinguish two filings for the *same* event on different days beyond the claim key (also
   correct, since the claim key already blocks).

## Fixes

- Encode the policy id in the scheduled item (add `policyId` to the scheduled item or use a
  delimiter that ids cannot contain, e.g. `:`), and parse it symmetrically in
  `settleDuePreventedPlanting`.
- Change the claim event window to `clock.ticks < event.expiresAtTick` to match `isEventActive`.
