# Findings and fixes - agritourism season revenue

Severity counts: **High 0 / Medium 2 / Low 2**. Source-verified from the current tree; no
dispatcher probe was run (`--seed 1` intended, not executed), so no runtime ledger delta
is claimed.

Defect classes ranked separately: mint defect, inert gate, dead/missing driver,
notice-only gate, silent default, caller-supplied authority.

---

## F66-01 - Medium - Forked standing curve and wrong default in the gross price

`hostAgritourism` computes `standingFactor = clamp(0.8, 1.2, 0.9 + standing/1000)` from
`state.neighbours?.[0]?.standing ?? 100`
(`src/farmbench/engine/diversified-enterprises.ts:568-572`). The published community
authority is `communityStandingMultiplier(standing) = 0.95 + standing/1000`
(`src/farmbench/engine/community.ts:142-144`) over
`averageCommunityStanding` (`community.ts:362-372`, neutral 50). Consequences:

- two standing-to-price curves exist for one concept and will drift;
- the factor depends on neighbour array order, not the farm's community standing;
- a farm with no neighbours earns the maximum factor 1.0 instead of the neutral 0.95;
- the 1.2 upper clamp is unreachable because standing is clamped to 0..100.

Live-caller chain: `offer_agritourism` (`tools/registry/diversification.ts:150-190`) ->
`hostAgritourism` -> local factor -> `revenueCents` -> `other_income` posting.

Fix: replace the local formula with
`communityStandingMultiplier(averageCommunityStanding(state))` and delete the local
clamp/default.

---

## F66-02 - Medium - Inert gate across years: the agritourism cover check omits the policy year context

`nonCropCoverageForAgritourism` (`src/farmbench/engine/programs.ts:1102-1126`) calls
`policyActive(policy.renewalDay, state.clock.day, nonCropReEnrolledDay(...))` with no
`yearContext`. `nonCropReEnrolledDay` returns only a day-of-year
(`src/farmbench/engine/non-crop-insurance.ts:735-751`), so a re-enrolment recorded in a
prior year satisfies the day comparison this year. The premium and claim paths pass
`{yearIndex, lapsedYearIndex, reEnrolledYearIndex}` and treat the same policy as lapsed
(`non-crop-insurance.ts:166-195, :767-812`). A large event can therefore be hosted on a
policy the insurance system considers lapsed.

Fix: pass the same year context at the agritourism gate, or read a persisted
current-year active flag.

---

## F66-03 - Low - Observability gap: the enterprise status does not disclose the gates

`get_enterprise_status` (`src/farmbench/tools/registry/diversification.ts:421-560`)
returns the events and the offering catalogue (season, per-offering max heads, price,
labour, standing delta) but not the non-crop policy requirement or current cover, the
aggregate 80-head/8-owner-hour daily caps, or the standing factor. The agent must learn
the gates from refusals.

Fix: add a `gates` block computed from the same helpers the host function uses.

---

## F66-04 - Low - Silent default: omitted heads hosts a one-head event

`offer_agritourism` calls `hostAgritourism(state, offeringId, numberArg(input, 'heads', 1),
state.clock)` (`diversification.ts:166-172`). A caller that forgets `heads` silently books
a one-head event and pays its labour instead of receiving a validation error.

Fix: require `heads` (return `VALIDATION_ERROR` when absent).

---

## What already works (not findings)

- Season, per-offering head cap, aggregate daily heads/owner-hours and event cap are all
  enforced (`diversified-enterprises.ts:510-567`).
- The >20-head insurance requirement is decoded from a persisted policy with a per-head
  exposure (`programs.ts:1102-1126`; `non-crop-insurance.ts:415-496`).
- Revenue and labour post as two balanced ledger entries, with cash rebalanced
  (`diversified-enterprises.ts:579-629`).
- Standing moves on the host neighbour (`diversified-enterprises.ts:605-610`).
- The offering catalogue is observable (`diversification.ts:554`).
