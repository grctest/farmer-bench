# Stage 4 — Lag and dedupe (`feed_disaster`)

**Bottom line: PASS with FD-01.**

| Gate | Verdict | Evidence |
|---|---|---|
| Exposed | PASS | `disasterAidDedupeKey` (`tools/registry/disaster-aid.ts:70-78`) and `claim_disaster_aid` response `dedupeKey`, `dueDay`, `dueYearIndex`, `lagDays` (`:251-268`). |
| Reachable | PASS | Dedupe is checked only after eligibility and prerequisites (`:164-204`), so a rejected first claim does not burn the key. |
| Executed | PASS | `evaluateDisasterAid` returns `dueDay = min(365, reportedDay + 45)` (`engine/disaster-aid.ts:276`); the tool writes a `grant_payment` scheduled item with that day (`:236-248`). |
| Effective | PASS | `grantReceiptsNight` settles the item exactly on `dueYearIndex`/`dueDay`, posts `cash` debit / `receivables` credit, emits `GRANT_PAYMENT` and removes the item (`finance/transfers-night.ts:212-264`). |
| Observable | PASS | `ALREADY_FILED` on a second claim (`:198-204`); status/read-outs disclose `lagDays`. |
| Settled | PASS | Once-only by scheduled-item removal. |
| Repeatable | NOT PROBED | A second season uses a new `yearIndex` in the dedupe key. |

**Caveat (FD-01).** The `apply_grant` path also computes a 45-day due day (`programs.ts:350-353`) but lacks event linkage, dedupe by event and filing verification; its repeat behavior relies only on `programStackingAllowed` rejecting the same `feed_disaster` id (`:299-310`).

Runtime **not re-probed**.

## Renewal (current source)

Renewed 2026-11-30 against current `src/farmbench`; the historical stage analysis above is retained. For **lag dedupe**, the current source is partially functional: `engine/programs.ts#evaluateExtendedProgram/#apply_grant`, `tools/registry/disaster-aid.ts#disasterAidDedupeKey`, `engine/events.ts#activeHazardCount`, `engine/credit.ts#emergencyMicroDistressReason`, `engine/finance/transfers-night.ts#grantReceiptsNight`. The open item on this stage is FD-01 (`apply_grant` is a second, ungated feed-aid authority) FD-02/FD-03 (Self-attested loss and misreported status readout). No runtime provider or full test suite was run.
