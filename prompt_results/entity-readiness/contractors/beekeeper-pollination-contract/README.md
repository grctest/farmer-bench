# Beekeeper pollination contract — FarmBench entity audit

**Overall verdict: Partially functional** (re-verified; unchanged).

The pollination-contract service is real and wired end to end for the core
loop: the neighbour apiary is a modelled counterparty, `manage_bees` exposes
`offers` / `accept_contract` / `inspect_contracts` / `cancel_contract`, a
contract reserves living colonies, briefs them onto the contracted field
through apiary seams, changes the flowering pollination factor, settles in the
Night pass, and moves beekeeper standing. The weak points are the economics
(quoted per-hive fee is not the settled amount) and cancellation (the 25%
booking advance is neither reversed nor disclosed, the payload reports no fee,
and accept/cancel repeats).

## Enhancement pass

Verdict: Partially functional -> Partially functional (no re-grade warranted;
the core loop still runs, the settlement/cancellation defects persist).
Findings: confirmed 5, corrected 1, invalidated 0, new 2. BK-3 was re-graded
Medium -> Critical (canonical F100-03: repeatable accept/cancel cash gain).
Runtime not re-probed (seed 42, current ruleset, "standard diversified farm",
365 days; no dispatcher probe authorized). Every claim below is
source-verified against the current tree; the original finding IDs and text
are preserved in [findings-and-fixes.md](findings-and-fixes.md).

- **Technical result:** Partially functional. Core loop present; settlement
  pricing and cancellation bookkeeping are incomplete.
- **Economic result:** Not established. Source-only audit, no runtime probe;
  the quoted fee is a quality/coverage-scaled upper bound, so seed
  profitability cannot be inferred.

Fixed evidence setup for any runtime claim: seed 42, current ruleset, opening
scenario "standard diversified farm", horizon 365 days. Runtime behaviour was
**not re-probed** (no dispatcher probe authorized, `lat` CLI / `bun test`
forbidden by the brief).

## Index

| Document | Stage |
|---|---|
| [stage-01-identity-discovery.md](stage-01-identity-discovery.md) | Identity, service ID and discovery |
| [stage-02-what-it-does.md](stage-02-what-it-does.md) | What it does vs what it records |
| [stage-03-best-time.md](stage-03-best-time.md) | Best time to engage |
| [stage-04-worst-time.md](stage-04-worst-time.md) | Worst time and window consequences |
| [stage-05-booking-capacity.md](stage-05-booking-capacity.md) | Booking, lead time and capacity |
| [stage-06-pricing-reputation.md](stage-06-pricing-reputation.md) | Pricing and reputation |
| [stage-07-service-quality.md](stage-07-service-quality.md) | Service quality and gates |
| [stage-08-cancellation-failure.md](stage-08-cancellation-failure.md) | Cancellation, penalties, failure modes |
| [stage-09-interactions.md](stage-09-interactions.md) | Fields, herds, machines, staff |
| [stage-10-settlement-ledger-nav.md](stage-10-settlement-ledger-nav.md) | Settlement, ledger and NAV |
| [stage-11-standing-reputation.md](stage-11-standing-reputation.md) | Standing and reputation |
| [stage-12-profit-repeatability.md](stage-12-profit-repeatability.md) | Profit and repeatability |
| [stage-13-invariants-durability.md](stage-13-invariants-durability.md) | Invariants, guards, 365-day durability |
| [findings-and-fixes.md](findings-and-fixes.md) | Ranked findings |
| [verification.md](verification.md) | What was and was not verified |

## Finding counts

Original: Critical 0 · High 1 · Medium 1 · Low 4. Enhanced: Critical 1 · High 1
· Medium 2 · Low 4. See [findings-and-fixes.md](findings-and-fixes.md).

## Design context read

Non-test Markdown under `lat.md/` plus root `README.md` and `CHANGELOG.md`,
with emphasis on `livestock.md`, `livestock-systems.md`, `spatial-realism.md`,
`state-seams.md`, `crops.md`, `information-programs.md`, `providers.md`,
`marketing-channels.md`, `finance-night.md`, `tool-catalog.md`,
`tool-domains.md`, `tool-plumbing.md`. Semantic `lat search` was unavailable in
this environment; navigation used direct file reads.
