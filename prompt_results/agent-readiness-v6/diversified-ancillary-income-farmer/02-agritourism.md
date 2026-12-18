# Stage 2 - Agritourism

**Audit header:** seed `1` (designated) - ruleset `realism_v1` - opening `standard` -
horizon 365 days / 1,460 ticks - source-only, runtime **not re-probed**.

## Scope

Host a seasonal offering with the required non-crop liability cover above 20 heads, paying
labour and earning a standing-scaled gross, recover from rejections, and avoid duplicate
events beyond the daily cap.

## Tool surface

| Tool | Domain / phase | Registration | Availability | Handler |
| --- | --- | --- | --- | --- |
| `offer_agritourism` | markets / `M/A/E` | `diversification.ts#diversificationToolEntries` order 130 | none | `hostAgritourism` |
| `enroll_non_crop_policy` | insurance / `M/A/E` | `insurance.ts#insuranceToolEntries` order 32.1 | none | inline; writes an encoded policy |
| `get_non_crop_insurance` | insurance / `*` | order 32 | none | inline quote |
| `renew_non_crop_policy` | insurance / `M/A/E` | order 32.2 | none | appends a re-enrol marker |
| `claim_non_crop_loss` | insurance / `M/A/E` | order 32.3 | none | inline settlement |

## Trace

### `offer_agritourism`

- **Public action / exact schema:** `diversificationToolEntries` order 130, `action:
  'offer_agritourism'`, phase `M/A/E`. Generated provider schema. The handler reads
  `offeringId`/`offering_id` and `heads`. The generated schema omits `heads`: canonical keys are
  `[action, heads, offeringId, offering_id, ...common]`, and
  `src/farmbench/tools/registry.ts#mutationToolArgKeys` keeps only keys whose words appear in the
  description/name/action. The description says "daily headcount", never "heads". Committed
  `docs/reference/tools/markets-17.json` shows `offering_id` present and `heads` absent. Finding
  **F18-04**.
- **Registration / availability predicate:** exactly one entry; `available` and `prerequisite`
  are absent, so it is visible in every state and phase `M/A/E`.
- **Handler:** `diversification.ts` -> `src/farmbench/engine/diversified-enterprises.ts#hostAgritourism`.
- **Engine mutation:** validates offering, heads 1..per-offering max, season window,
  non-crop cover, daily 80-head and 8-owner-hour caps, 40-event cap and labour cash; posts
  revenue `cash` debit / `other_income` credit, then labour `custom_work` debit / `cash` credit;
  adjusts the first neighbour's standing; appends an `AgritourismEvent`.
- **Scheduler / Night caller:** none. The action is manual only; no Night pass hosts events.
- **Persisted state / invariants:** `extendedSystems.diversified.events`, bounded by
  `MAX_AGRITOURISM_EVENTS` (40) and validated by
  `src/farmbench/engine/state/invariants-extra.ts#assertDiversifiedState` (heads >= 1, money
  safe integers, day 1..365). The event id is `AGRI-<year>-<events.length+1>`.
- **Observation / alert:** only the count of events appears in the observation; `get_enterprise_status`
  publishes the raw events and offerings. No alert or deadline for an open season window.
- **Ledger / NAV settlement:** revenue and labour post once per call; events carry no NAV.
  Standing feeds `environmentalQualityBreakdown.standingCents` at `STANDING_CENTS_PER_POINT`.
- **Exact source symbols:** `hostAgritourism`, `AGRITOURISM_OFFERINGS`,
  `MAX_AGRITOURISM_HEADS_PER_DAY`, `MAX_AGRITOURISM_OWNER_HOURS_PER_DAY`.
- **Evidence class:** source-verified (engine and schema); committed-artifact (tools shard).

### Insurance prerequisite (`enroll_non_crop_policy`, `get_non_crop_insurance`, `renew`, `claim`)

- **Gate:** `src/farmbench/engine/programs.ts#nonCropCoverageForAgritourism` returns true at
  <= 20 heads, else requires a decoded policy with `sumInsuredCents >= heads * 25_000`
  (`AGRITOURISM_LIABILITY_CENTS_PER_HEAD`) and
  `src/farmbench/engine/non-crop-insurance.ts#policyActive(renewalDay, day, reEnrolledDay)`.
- **Enrollment:** `enroll_non_crop_policy` requires `policyId` to name a real machine/equipment/
  structure, a positive `sumInsuredCents`, a deductible below the sum insured and a renewal day
  between today and 365. The provider schema omits `sumInsuredCents`, `deductibleCents` and
  `carriedCents` (same description-narrowing mechanism), so the handler's default `0` fails
  `VALIDATION_ERROR`. Native callers cannot enroll. Finding **F18-02**.
- **Read:** `get_non_crop_insurance` cannot receive `policyId` natively (F18-03).
- **Night caller:** `src/farmbench/engine/finance/lending-night.ts#settlementSweepsNight` calls
  `settleDueNonCropPremiums`, which posts the annual premium on the policy's `renewalDay` and
  records lapse markers. There is **no** premium charge at enrollment.
- **Premium/coverage timing:** while `day <= renewalDay` the policy is active even if no premium
  has been paid; the premium posts only on the renewal day. An agent enrolling with
  `renewalDay: 365` can host all season before paying.
- **Year context:** `nonCropCoverageForAgritourism` omits the `yearContext` argument that
  `policyActive` documents for keeping a lapsed policy lapsed across the year reset (F18-26).
- **Claim path:** `claim_non_crop_loss` keeps `policyId` in its provider schema because its
  description names policies; it requires an incident/event/asset-backed loss, a 30-day notice
  and a non-lapsed policy.
- **Evidence class:** source-verified.

## Evidence matrix

| # | Claim | Evidence class | Source | Result |
| --- | --- | --- | --- | --- |
| 1 | One registration, correct domain/phase, provider-visible | source-verified | `diversificationToolEntries` order 130 | pass |
| 2 | The exported schema admits `offeringId` | source-verified | canonical `offering_id` retained | pass |
| 3 | The exported schema admits `heads` | source-verified + committed-artifact | `mutationToolArgKeys`; `docs/reference/tools/markets-17.json` | **fail** (F18-04) |
| 4 | Season window and per-offering max are enforced | source-verified | `hostAgritourism` season/head checks | pass |
| 5 | Non-crop cover is required above 20 heads | source-verified | `nonCropCoverageForAgritourism` | pass (engine) |
| 6 | The cover can be obtained through the public surface | source-verified | `enroll_non_crop_policy` schema narrowing | **fail** (F18-02) |
| 7 | A policy can be inspected by id | source-verified | `get_non_crop_insurance` schema narrowing | **fail** (F18-03) |
| 8 | Revenue and labour post balanced and cash reconciles to the ledger | source-verified | two `postLedgerEntry` calls; `cashCents = accountBalanceCents(ledger,'cash')` | pass |
| 9 | Duplicate/replayed events are bounded | source-verified | no per-event once key; dispatcher round idempotency only; 40-event cap | partial - intended repeats are allowed, cap is permanent |
| 10 | Rejection recovery is specific | source-verified | `UNKNOWN_PROGRAM`, `OUT_OF_SEASON`, `INSURANCE_REQUIRED` (names `enroll_non_crop_policy`), `CAPACITY_EXCEEDED`, `RECORD_CAP_EXCEEDED`, `INSUFFICIENT_FUNDS` | pass, except the insurance tool it names |
| 11 | A second season cycle is possible | source-verified | 40-record lifetime cap with no prune or retire path | **fail** (F18-18) |
| 12 | Standing moves on the named neighbour | source-verified | `adjustNeighbourStanding(state, neighbours[0]?.id ?? '', ...)` | pass (no-op without neighbours) |

## Stage verdict

**Partially functional.** The engine action is complete and balanced, and the season/headcount/
owner-hour gates are real. The provider surface cannot set `heads` and cannot enroll the
insurance the gate requires, so the advertised full-size offering path is unreachable for a
native tool caller; the 40-event lifetime cap then ends the enterprise permanently.

## Notes / non-findings

- Rejection is non-destructive: every failure returns the original `state`.
- Multiple events per day are intentional (daily caps), not duplicates; the dispatcher's
  round-scoped idempotency key protects a replay of the same round.
- The labour posting uses the `custom_work` income account rather than `labor` (classification
  note in F18-26); net profit is unchanged.
- `settle_florist_demand` and `get_flower_enterprise_budget` are registered in the same group
  but belong to the flower enterprise, not this persona, and were not exercised.
