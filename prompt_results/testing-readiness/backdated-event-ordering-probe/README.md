# Backdated-event ordering probe

> Audit-only test strategy. Nothing here changes source, catalogs, config or `lat.md`.

## What was asked

Adopt an agent that reports a qualifying loss well after the event day and tries to re-file it with a backdated
effective date. Verify that: the filing key deduplicates across attempts; eligibility is judged at the event's
tick, not the reporting tick; no earlier canonical row is rewritten; and the same loss cannot also collect a full
insurance indemnity.

## Overall verdict: **Partially functional**

`original verdict -> enhanced verdict`: Partially functional -> Partially functional (verdict held on
re-verification).

**Enhancement pass:** 7 original findings re-verified: 6 confirmed, 1 corrected (DA-3 scope), 0 invalidated,
2 new (NEW-01 Low, NEW-02 Low). See `findings-and-fixes.md`.

The event-time core is real and source-verified: a claim evaluates the catalog event at the persisted loss day
(`disasterEventActiveOnDay` in [[src/farmbench/engine/disaster-aid.ts#eventCoversLossDay]]), the state-backed
filing overrides caller-supplied loss day/acres/documents
([[src/farmbench/engine/disaster-aid.ts#evaluateDisasterAid]]), and a repeated claim for the same
kind/event/field/year returns `ALREADY_FILED` from a persisted dedupe key
([[src/farmbench/tools/registry/disaster-aid.ts#disasterAidDedupeKey]]). The filing and claim tools are registered
and reachable ([[src/farmbench/tools/registry.ts]], order 54.5 and 59.95).

Four gaps keep it from being fully functional, all source-verified:

1. The 30-day notice clock trusts the caller-supplied `reportedDay`, which is never bound to the clock or the filing.
2. The recovery cap is per-field while the filing is per-event/year, so a re-file plus a claim under a different
   `fieldId` can recover past the cap.
3. A genuinely late filing that crosses the year boundary cannot be made at all.
4. The insurance/no-stacking guard reads *settled* policies, but insurance settles on day 365 Night, after any
   in-year disaster claim, so the guard is effectively unreachable for a normal claim.

## Technical vs economic result

- **Technical:** filing/dedupe/effective-tick path works; the persisted `aidFilings` seam has no invariant and the
  `grant_payment` scheduled item is unvalidated.
- **Economic:** the "pay once, at the right amount, no double recovery" objective is **not** met for the insurance
  stacking case or the multi-field re-file case.

## Stage index

| Stage | File | Verdict |
|---|---|---|
| State-backed filing and forged/backdated form | `stage-filing.md` | Partially functional |
| Effective tick and late-but-honest notice | `stage-effective-tick.md` | Partially functional |
| Re-file dedupe | `stage-dedupe.md` | Functional (same field) / bypassable (new field) |
| No history rewrite and state invariants | `stage-history-invariants.md` | Partially functional |
| No stacking with insurance | `stage-no-stacking.md` | Not functional |

Evidence labels used: **source-verified** (file:line), **committed-artifact**, **runtime-probed**, **historical**.
No dispatcher probe was run, so no stage is labelled runtime-probed. Fixed setup: seed 42, current ruleset,
opening scenario "standard diversified farm", horizon 365 days; runtime **not re-probed**.
