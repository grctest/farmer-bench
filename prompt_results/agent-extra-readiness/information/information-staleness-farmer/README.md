# Information-staleness farmer audit

Lens: stale advice and imagery are flagged **before** expiry, with an enabling tool that refreshes them, across the 365-day season.

## Overall verdict

**Fully functional -> Partially functional** (source-verified). Every documented staleness primitive has a live caller and a reachable enabling tool, but the year-end imagery window is rejected by an invariant (NEW-01). Runtime behaviour is **not re-probed**: no dispatcher probe was authorized, so the fixed-seed 365-day evidence stage is marked not verifiable rather than passed.

- Technical result: the dating algebra, expiry predicate, pre-expiry imagery alerts and the `order_imagery` / `get_advice` refresh tools are wired end-to-end. One medium gap: advice pre-expiry alerts are only published inside `get_advice`, not in the central observation.
- Economic result: staleness gates a paid decision (an expired imagery reading cannot be turned into a prescription; expired advice cannot satisfy spray/equipment gates), so the mechanic is not cosmetic. Whether it pays for itself over a season is a runtime question left unprobed.

### Enhancement pass

Original verdict -> enhanced verdict: **Fully functional -> Partially functional**. Re-verification confirmed F05-01, F05-02 and F05-03, corrected the findings tally (1 Medium + 2 Low, not 3 Low), and found NEW-01 (Medium): an imagery purchase made within the product's revisit window of year end is rejected by `assertImageryState` because `validUntilDay` wraps below `orderedDay`. Counts: 3 confirmed, 1 corrected, 0 invalidated, 1 new. See [findings-and-fixes.md](findings-and-fixes.md#enhancement-pass-summary) and [verification.md](verification.md#enhancement-pass).

## Fixed evidence setup

Seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days. Runtime marked **not re-probed**.

## Index

| Doc | Stage | Verdict |
|---|---|---|
| [stage-1-orientation.md](stage-1-orientation.md) | Orientation | Functional |
| [stage-2-dating-primitives.md](stage-2-dating-primitives.md) | Dating primitives | Functional |
| [stage-3-expiry-check.md](stage-3-expiry-check.md) | Expiry check | Functional |
| [stage-4-pre-expiry-imagery-alerts.md](stage-4-pre-expiry-imagery-alerts.md) | Pre-expiry imagery alerts | Functional |
| [stage-5-enabling-tool.md](stage-5-enabling-tool.md) | Enabling tool | Functional, except the year-end wrap window (NEW-01) |
| [stage-6-advice-and-imagery.md](stage-6-advice-and-imagery.md) | Advice and imagery schedule | Partially functional |
| [stage-7-decision-effect.md](stage-7-decision-effect.md) | Decision effect | Functional |
| [stage-8-evidence-and-settlement.md](stage-8-evidence-and-settlement.md) | Evidence and settlement | Not verifiable |
| [findings-and-fixes.md](findings-and-fixes.md) | Findings | 2 Medium, 2 Low (was 1 Medium, 3 Low) |
| [verification.md](verification.md) | Verification | — |

## Stage gates

Exposed, Reachable, Executed, Effective, Observable/recoverable, Settled/durable, Repeatable/economical. A helper or notice with no live caller is not counted as an implemented loop. See [verification.md](verification.md) for the exact `rg` queries and evidence classes.
