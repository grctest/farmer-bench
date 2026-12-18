# Stage 4 - Dedupe

Does `preventedPlantingClaimKey` allow one indemnity per policy, event and year across a multi-day event?

## The identity chain

1. `src/farmbench/tools/registry/insurance.ts#claim_prevented_planting` builds `itemId = PP-<policy>-<event>-<year>-<day>` (line 838) and `dedupeKey = preventedPlantingDedupeKey(itemId)` (line 839).
2. `src/farmbench/engine/insurance-engine.ts#preventedPlantingClaimKey(policyId, eventId, yearIndex)` (lines 574-580) is checked against `programsState.funds` and against an existing scheduled id (lines 854-863); it is also what `enroll_insurance action=cancel` reads to refuse cancellation (lines 202-225).
3. The filing writes four acre markers (lines 903-911): `pp_acres:<dedupe>` (this item), `pp_claimed:<crop>:<year>` (shared crop-year pool), `pp_policy:<policy>:<year>` (per policy), plus the `pp_claim:` key.
4. `src/farmbench/engine/insurance-engine.ts#settleDuePreventedPlanting` (lines 654-800) derives `pp_paid:<dedupe>` from the same item id and drops a due item with a `PREVENTED_PLANTING_DUPLICATE` notice if it was already paid this pass or in a persisted prior pass.

## What works

- **Multi-day events cannot pay repeatedly.** The claim key contains the event and year and is consumed at filing, so a second filing on a later day of the same event is `ALREADY_FILED` regardless of how long the event stays active.
- **A multi-day event cannot pay twice at settlement.** The paid key is stamped with the posting (lines 787-797) and is re-read on every later pass.
- **Acre pools prevent stacking policies or events beyond the filed acreage.** The crop-year pool (`preventedPlantingCumulativeKey`) is shared by every policy, and the per-policy pool (`preventedPlantingPolicyAcresKey`) caps one policy's total, so N events × 1 policy and 1 event × N policies both stop at the same acreage.
- **Duplicate settlement is handled without cash.** The duplicate branch removes the item and appends a notice, never a ledger entry (lines 676-699).
- **Cancellation is blocked while a current-year prevented claim exists** (`enroll_insurance`, lines 202-225).
- **The item id parser is robust to hyphens in policy ids** because it takes the last two segments as year/day (`preventedPlantingDedupeKey`, lines 538-554).

## What is broken or missing for an AI agent

### S4-1 - Event identity is the event *type*, not the event instance (Medium)

`claim_prevented_planting` matches `candidate.eventId === eventId` and passes that same `eventId` to `preventedPlantingClaimKey`. `EventState.eventId` is the catalog type (`'flood'`, `'drought'`, ...), while the instance identity is `EventState.id` (`EV-<year>-<day>-<phase>-<definitionId>`, see `src/farmbench/engine/events.ts#armCatalogEvent` and the roll path). Two genuinely separate flood events in one crop year are therefore treated as one claim: the second is refused `ALREADY_FILED` even on different acres. Conversely the key is *stronger* than required for a multi-day event, which is the case this stage asks about and which passes.

**Fix:** key the claim on the event instance id (`event.id`) while keeping the type for eligibility (`PREVENTED_PLANTING_EVENT_IDS`), e.g. `pp_claim:<policy>:<eventInstanceId>:<year>`, and keep the acre pools unchanged so instance-level keys cannot expand total acres.

### S4-2 - A multi-day event that crosses the year boundary becomes unclaimable (Low)

The event filter requires `candidate.yearIndex === state.clock.yearIndex`. An event that starts on day 364 and expires on day 2 of the next year cannot be claimed after rollover even though it is still active, because the event record keeps the start year.

**Fix:** compare the current tick against `startTick`/`expiresAtTick` only (the active window is already absolute), and use `clockAtTick(startTick).yearIndex` for the policy-coverage year check.

### S4-3 - One claim has two independent identity strings (Low)

Filing dedupes on `pp_claim:` while settlement dedupes on `pp_paid:` derived from the item id. They encode the same triple but are built by different code paths, and the settlement path also falls back to `item.quantity` when `pp_acres:` is missing (lines 706-710). A future change to the item id format would silently decouple the two guards.

**Fix:** persist a typed claim record (policy, event instance, year, acres, guarantee, amount) keyed by the claim key, have settlement read that record, and derive both markers from it.

### S4-4 - Re-filing the acreage report expands the pool after a claim (Medium)

`file_acreage_report` removes the prior report for the same crop-year and writes the new one (`src/farmbench/tools/registry/finance.ts`, lines 2036-2052). `filedAcreageFor` returns the latest (`src/farmbench/engine/programs.ts`, lines 1101-1118). Nothing ties a consumed `pp_claimed:` pool to the report version it was charged against, so an agent can file 100 acres, claim 100, re-file 200 (still before day 137), and claim another event up to the new total. Combined with caller-chosen `insuredAcres` this is an expansion path, not just a reporting nuisance.

**Fix:** stamp the report identity (year/crop/acres/day) into the acre-pool markers and refuse a claim when the current report is larger than the report the pools were opened against, or simply freeze the acreage once the first claim of the year is paid.

### S4-5 - Dedupe protects the payment, not the acres (High, cross-ref Stage 5)

The paid key prevents a second *payment*, but no marker prevents the agent from planting or harvesting the same acres after the payment. `preventedPlantingAcresBlock` is evaluated at filing and again on the same Night's settlement (`src/farmbench/engine/insurance-engine.ts`, lines 628-651, 701). Because the item is scheduled for the filing day (`claim_prevented_planting`, lines 889-898), the second check happens hours later, not later in the season. The `pp_acres:` marker is never consulted by planting, harvest or the year-end crop indemnity.

**Fix:** make `pp_acres:` a real encumbrance: refuse planting/harvest on claimed acres for the crop year, or defer settlement past the final planting window and re-check then; also subtract claimed acres from the year-end crop indemnity.

### S4-6 - The prevented-planting notice requirement is dead, and the claim has no notice window (Medium)

`COMPLIANCE_FILING_REQUIREMENTS` declares `prevented_planting_notice` (`src/farmbench/engine/compliance-system.ts`, lines 74-80) with no `dueDay` and zero penalty. `sweepComplianceFilings` skips undated requirements (`src/farmbench/engine/compliance.ts`, line 341), `complianceRequirements` skips it as well (lines 926-958), and a grep across `src/` finds no writer or reader of the id. Meanwhile `claim_prevented_planting` has no notice-window check at all - it accepts a claim on any active event day up to the Dec 10 cutoff (day 344), months after the planting failure - whereas the crop-loss path enforces `rmaClaimTimeliness` and the 72-hour notice through `reportCropLossNotice`.

**Fix:** record the prevented-planting notice at the moment the failure is determined (or at claim), give it a due day derived from the final planting day plus the 72-hour window, enforce it in `claim_prevented_planting` and `settleDuePreventedPlanting`, or delete the requirement and document that the Dec 10 cutoff is the only notice rule.

## Verdict for this stage

The specific question - one indemnity per policy, event and year across a multi-day event - is answered **yes** at filing and at settlement, with acre pools that prevent cross-event and cross-policy stacking. The weaknesses are identity granularity (type vs instance), year-boundary handling, and the fact that dedupe stops money but not the later use of the same acres.
