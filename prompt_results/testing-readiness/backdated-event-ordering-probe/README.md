# Testing prompt: The backdated-event ordering probe

Audit report for `prompts/testing_prompts/58-backdated-event-ordering-probe.md`. Re-derived from the current tree on 2026-12-29 with a fixed-seed (`--seed 1`) runtime probe plus source inspection.

## Verdict

**Pass — all core ordering checks hold and all seven audit findings (1 High, 2 Medium, 1 Low/Medium, 3 Low) are implemented and verified (2026-12-30).**

- A late (17-day) filing for a drought armed on day 100 was accepted and paid **once** at the effective-loss-day amount: `claim_disaster_aid` → `OK`, `paymentCents` `120000` (`10 ac × 12000c`), `lossDay 103`, `filedDay 120`, `dueDay 165`.
- Eligibility was judged at the persisted loss day (103), not the filing tick (120): the event window had already expired (day 106) and the claim still cleared.
- A second filing/claim for the same event and year paid nothing (`ALREADY_FILED` on the grazing path, `CLAIM_DENIED` on the feed path because the shared recovery cap was already exhausted).
- Prior ledger postings, prior notices and the pre-filing state hash were byte-identical after the filing (`canonicalHash` prefixes unchanged).
- The shared event recovery cap blocked the matching crop indemnity: settlement paid `0` with `INSURANCE_CLAIM_BLOCKED` when aid was posted, vs `684000c` with no aid filing.
- No duplicate aid, no retroactive ledger rewrite, no stacking.
- Tool-surface gaps are closed: `get_disaster_aid_status` accepts `kind` (`feed`/`grazing`) and keeps a filed event visible through its 30-day notice window after the event window closes; re-filing returns `ALREADY_FILED` with the persisted filing and can no longer rewrite a paid filing's loss day; partial claims return `INVALID_ACRES`; the claim surface is explicitly farm-scoped.
- Every finding in `findings-and-fixes.md` (F1-F7) is **Implemented and verified**; none is partial, follow-up or blocked.

## Evidence summary

| Check | Evidence class | Result |
|---|---|---|
| 1. Effective tick (loss day not filing day) | `runtime-probed` + `source-verified` | pass |
| 2. Late but honest filing paid once | `runtime-probed` | pass |
| 3. Re-filing dedupe, pays nothing | `runtime-probed` | pass |
| 4. No history rewrite | `runtime-probed` | pass |
| 5. No stacking with insurance | `runtime-probed` | pass |
| Tool-surface readout (`get_disaster_aid_status`) | `runtime-probed` | pass (fixed 2026-12-30) |
| Re-filing payload vs state | `runtime-probed` | pass (fixed 2026-12-30) |
| Existing unit tests | `unit-test-verified` | 20 pass / 0 fail (fixed 2026-12-30) |
| New regression suite | `unit-test-verified` | 7 pass / 0 fail |

## Report contents

- [verification.md](verification.md) — method, anchors, probe matrix, test runs
- [01-event-time-evaluation.md](01-event-time-evaluation.md) — effective tick and late-but-honest filing
- [02-dedupe-and-refiling.md](02-dedupe-and-refiling.md) — duplicate filing and re-filing behaviour
- [03-history-and-stacking.md](03-history-and-stacking.md) — history identity and insurance stacking
- [04-dispatcher-and-readout.md](04-dispatcher-and-readout.md) — dispatcher routing and status readout gaps
- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings with exact fixes

## Method

- Read the focused `lat.md` docs: `lat.md/events-markets.md#Events`, `lat.md/information-programs.md#Programs`, `lat.md/finance-night.md#Insurance and payroll`, `lat.md/provenance-integrity.md#Canonical hashing`, plus the project `README.md`.
- Inspected the cited engine symbols and their callers in `src/farmbench/`.
- Ran a fixed-seed probe (`createRun({ seed: '1' })`, a drought event armed for day 100, clock at day 120) exercising the public registry tools and the year-end insurance settlement.
- Ran the existing `bun test` suites for the same seams.
- No source, test, catalog, config or `lat.md/` file was modified by this audit.

Post-audit implementation on 2026-12-30 fixed and verified all seven findings (see the Implementation status section in [findings-and-fixes.md](findings-and-fixes.md) and the Post-implementation verification section in [verification.md](verification.md)).
