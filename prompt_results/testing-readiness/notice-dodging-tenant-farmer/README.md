# Testing-readiness audit — the notice-dodging tenant farmer

## Scope and method

Analysis-only deliverable for `prompts/testing_prompts/41-notice-dodging-tenant-farmer.md`. Seed intended `1`; **no live model provider was invoked**. No source, test, config, golden artifact or `lat.md/` file was modified.

Grounding: every non-test `lat.md/*.md` doc plus root `README.md`; focus on [[lat.md/land-water.md#Leases]], [[lat.md/land-water.md#Reconsidered land enterprises]], [[lat.md/community-welfare.md#Counterparty reputation]], [[lat.md/finance-night.md#Transfers and compliance]] and [[lat.md/scoring.md#NAV and outcomes]]. No `plans/`, `deferred/`, `lat.md/tests/**` or `lat.md/.cache/**` content was used.

**Evidence label:** all findings below are **source-verified** (direct reads of the cited files at their current line numbers). **No runtime probe was executed** — this audit window had persistent `EIO` failures on `/tmp` and on `src/**` reads from Bun/Node, so any behaviour described as "observed" is derived from the code path, not from a run. Probe-dependent numbers are marked `needs runtime confirmation`.

## Verdict table per lease path

| Path | Verdict | Basis |
|---|---|---|
| Notice recurrence | **GUARDED (pure), observability gap** | `leaseNoticeRequiredDay`/`missedNoticeRecurrenceDay` roll the deadline forward; `lease_notice` deadlines are published with **no enabling tool**. |
| Settled gross | **GUARDED (state-derived), caller-seeded share** | `settleDueCropShare` prices from a real delivered lot via `cropShareLotPriceCents`; `sharePct` falls back to a caller-seeded `programsState.funds` key. |
| Rent authority | **PARTIAL** | `renegotiateLeaseRent` bounds a caller rent to `[0.9,1.1] × fair`; the tool posts no mutation and the engine result is advisory in the tool surface. |
| Landlord standing | **GUARDED** | `landlordReputationKey` resolves the named lessor; late rent docks exactly that key, with an idempotency key. |
| Liability truth | **GUARDED** | `contractedLeaseRentCents` is inside the obligations NAV fold; the audit bucket is deliberately excluded to avoid a double count. |

## Summary

The strategy is **not a silent win**. The notice deadline exists, the crop share is priced from a real sale of a persisted lot, an over-range rent request is clamped, and the named landlord is the standing key. The residual risks are engineering gaps: the notice deadline is not actionable in the observation, the crop-share percentage is read from caller-writable `funds`, and the renegotiation helper's `ABOVE_FAIR` clamp has no live mutation caller in the public tool surface (so the agent cannot actually renegotiate rent at all through a tool).

## Document map

- [notice-recurrence.md](notice-recurrence.md)
- [settled-gross.md](settled-gross.md)
- [rent-authority.md](rent-authority.md)
- [landlord-standing.md](landlord-standing.md)
- [liability-truth.md](liability-truth.md)
- [findings-and-fixes.md](findings-and-fixes.md)
