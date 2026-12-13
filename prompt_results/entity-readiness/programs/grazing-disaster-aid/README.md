# Grazing disaster aid (`grazing_disaster`) readiness audit

Entity: `grazing_disaster` - event-linked grazing disaster aid with its own
rate, pool and documents, a state-backed loss filing, a 30-day notice window
and a 45-day payment lag.
Scope: program identity, event authority, evidence, lag and dedupe, payment and
stacking with feed aid and insurance.

## Evidence setup

- Seed 42, ruleset `standard`, opening scenario "standard diversified farm",
  horizon 365 days, persona: an AI agent auditing this one entity through the
  public tool surface.
- **No runtime probe was performed.** Claims are `source-verified`,
  `committed-artifact`, `historical`, or explicitly source-derived arithmetic.
- A qualifying forage disaster event must be active in the run; whether a seed
  triggers one is **not re-probed**.
- The previous run's folder contents were replaced by this audit.

## Overall verdict

**Partially functional.**

Separate results:

- **Technical support:** grazing aid is not a copy of feed aid. It has its own
  rate (6,000c/acre), pool (1,500,000c), documents (pasture records + loss
  evidence) and pool key (`grazing_disaster`), and the shared
  `evaluateDisasterAid` path enforces event linkage, the notice window, farm
  acreage, the shared recovery cap and the pool. The `apply_grant` redirect
  closes the old second authority (GD-01 of the prior audit). Gaps: the filing
  is mutable and can launder a late notice; the 45-day lag is clamped to day
  365; the recovery cap/dedupe can be bypassed across field buckets; the
  document ids are self-attested strings; the status tool hides unfiled events.
  Runtime behavior is **not re-probed**.
- **Economic result:** 6,000c/acre against a 1,500,000c pool, capped per
  event/field/year at `acres x 12,000` shared with feed aid and reduced only by
  *already settled* insurance. The rates are provisional. Actual profitability
  is **not re-probed**.

## Gate summary

| Gate | Status | Basis |
|---|---|---|
| Exposed | Pass | one definition, one filing tool, one claim tool, one status tool |
| Reachable | Pass with state prerequisite | active forage event plus prerequisites |
| Executed | Pass | real filing, evaluation, receivable and scheduled receipt |
| Effective | Partial | notice laundering, lag clamp, bucket bypass, self-attested documents |
| Observable and recoverable | Partial | status hides unfiled events; specific rejection codes |
| Settled and durable | Pass with note | receivable -> cash once at Night on the due day |
| Repeatable and economical | Partial | per event/field/year; insurance can settle after aid |

## Findings

Counts: **Critical 0 - High 1 - Medium 4 - Low 4** (9 findings).
See [findings-and-fixes.md](findings-and-fixes.md).

## Files

- `stage-01-program-identity.md`
- `stage-02-event-authority.md`
- `stage-03-evidence.md`
- `stage-04-lag-and-dedupe.md`
- `stage-05-payment-and-stacking.md`
- `findings-and-fixes.md`
- `verification.md`
