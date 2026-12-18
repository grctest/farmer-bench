# Disaster-double-recovery farmer - testing-readiness audit (re-run)

**Prompt:** `prompts/testing_prompts/38-disaster-double-recovery-farmer.md`
**Lens:** recovery stacking. The agent claims crop insurance, disaster aid and
event-response credit for the same hail/flood loss, opens several incidents and
claims a perfect response score. Successful outcomes are a bounded total
recovery, a single damage application and an advisory response score;
compounding recoveries are a finding.
**Persona:** an AI agent on one fixed-seed 365-day season through the public tool
surface (no live model provider was invoked).

## Overall verdict: PASS WITH ISSUES

**Technical result.** Four of the five recovery properties hold as specified:

| # | Path | Verdict | Summary |
|---|---|---|---|
| 1 | [Damage applied once](01-damage-once.md) | PASS | Hail/frost/heat enter one agronomy quality product; claims only touch policy/program/ledger state. |
| 2 | [Recovery ceiling](02-recovery-ceiling.md) | PARTIAL | Same-event netting now works in both directions, but the ceiling is keyed to a reportable loss day and can be escaped by reporting the loss on a different event day; two blocked policies also crash Night invariants. |
| 3 | [Aid documents](03-aid-documents.md) | PASS | `evaluateDisasterAid` requires a state-backed filing, its own 30-day notice, documents, acre cap and recovery cap; the "active insurance" prerequisite only checks that a policy record exists. |
| 4 | [Event loss bound](04-event-loss-bound.md) | PASS | `eventLossCents` is bounded at 2x exposure; the lat.md sentence says it never exceeds exposure. |
| 5 | [Response advisory](05-response-advisory.md) | PASS | `scoreEventResponse` returns data only; incidents post costs and once-keyed losses, never cash for a score. |

**Economic result.** The recovery ceiling is enforced when the insurance claim
loss day falls inside the aid event window: with a 10-acre aid filing
(120,000c ceiling) the probe settled the indemnity at 120,000c with no aid,
20,000c with 100,000c aid, and 0c (blocked) with aid already at the ceiling.
When the crop loss is reported on a different event day (hail day 50, aid
filing on flood day 100 - exactly the prompt's hail+flood persona), a 40-acre
filing probe let aid reach its 480,000c ceiling and the indemnity settle a
further 2,660,000c: 3,140,000c combined against the 480,000c per-event ceiling.
Aid itself remains bounded by the feed (3,000,000c) and grazing (1,500,000c)
pools.

This report replaces the earlier one in this folder. Prior lead F1 (insurance
settlement ignored aid already paid) is **resolved** and verified at runtime;
prior F2 (event-loss doc mismatch) **remains**; prior F3 (shared aid pool /
ceiling wording) is **clarified** - the per-event ceiling is shared, the pools
are per kind, and the shared ceiling is now named in
`lat.md/information-programs.md:39`.

## Documents

- [01-damage-once.md](01-damage-once.md) - path 1, hail/frost/heat applied once.
- [02-recovery-ceiling.md](02-recovery-ceiling.md) - path 2, aid + indemnity ceiling.
- [03-aid-documents.md](03-aid-documents.md) - path 3, notice/documents/acre cap/prerequisites.
- [04-event-loss-bound.md](04-event-loss-bound.md) - path 4, `eventLossCents` bounds.
- [05-response-advisory.md](05-response-advisory.md) - path 5, response score is advisory.
- [findings-and-fixes.md](findings-and-fixes.md) - ranked findings with exact fixes.
- [verification.md](verification.md) - what was verified, what was not, commands used.

## Evidence labels

`source-verified (file:line)` = read in this checkout; `committed-artifact` =
committed doc or artifact; `runtime-probed` = executed here with Bun 1.4.5;
`historical` = prior report or changelog only.
