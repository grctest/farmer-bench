# Feed disaster aid (`feed_disaster`) readiness audit

Entity: `feed_disaster` - event-linked feed disaster aid with a state-backed
loss filing, a 30-day notice window, a 45-day payment lag and a shared pool.
Scope: program identity, loss authority, documents and notice, lag and dedupe,
payment and cap.

## Evidence setup

- Seed 42, ruleset `standard`, opening scenario "standard diversified farm",
  horizon 365 days, persona: an AI agent auditing this one entity through the
  public tool surface.
- **No runtime probe was performed.** Claims are `source-verified`,
  `committed-artifact`, `historical`, or explicitly source-derived arithmetic.
- A qualifying forage disaster event (`drought`, `flood`, `winter_storm`,
  `forage_failure`, `heat_wave`, `cold_snap` in
  `src/farmbench/engine/disaster-aid.ts#FORAGE_DISASTER_EVENTS`) must be active
  in the run; whether a given seed triggers one is **not re-probed**.
- The previous run's folder contents were replaced by this audit.

## Overall verdict

**Partially functional.**

Separate results:

- **Technical support:** the claim path is real and state-bound: the filing
  tool anchors event, loss day, acres and documents; `evaluateDisasterAid`
  requires the event to cover the loss day, applies the 30-day notice, the
  document set, farm acreage, the recovery cap (including settled insurance)
  and the shared pool; the payment posts as a receivable and is settled to cash
  by `grantReceiptsNight` on the due day. The `apply_grant` feed-aid redirect
  closes the old second authority (FD-01 of the prior audit). Gaps: a second
  filing silently replaces the first and lets a late loss become timely by
  moving `lossDay`; the 30-day window is checked only at claim, not at filing;
  the 45-day lag is clamped to day 365; the recovery cap and dedupe can be
  bypassed by mixing a farm-wide claim with field claims; `get_disaster_aid_status`
  hides active events until a complete filing exists. Runtime behavior is **not
  re-probed**.
- **Economic result:** the feed rate is 12,000c/acre against a 3,000,000c pool,
  bounded per event+field by `acres x 12,000` less prior aid and insurance.
  These are provisional constants (`DISASTER_AID_RATES_CENTS` comment says
  "awaiting source calibration"). Actual profitability is **not re-probed**.

## Gate summary

| Gate | Status | Basis |
|---|---|---|
| Exposed | Pass | one filing tool, one claim tool, one status tool, one definition |
| Reachable | Pass with state prerequisite | needs an active forage disaster event and prerequisites |
| Executed | Pass | real filing, evaluation, receivable, scheduled receipt |
| Effective | Partial | notice laundering, lag clamp, cap bucket bypass |
| Observable and recoverable | Partial | status hides unfiled events; rejection codes are specific |
| Settled and durable | Pass with note | receivable -> cash once at Night on the due day |
| Repeatable and economical | Partial | per event/field/year caps; pool depletes for the run |

## Findings

Counts: **Critical 0 - High 1 - Medium 3 - Low 3** (7 findings).
See [findings-and-fixes.md](findings-and-fixes.md).

## Files

- `stage-01-program-identity.md`
- `stage-02-loss-authority.md`
- `stage-03-documents-and-notice.md`
- `stage-04-lag-and-dedupe.md`
- `stage-05-payment-and-cap.md`
- `findings-and-fixes.md`
- `verification.md`
