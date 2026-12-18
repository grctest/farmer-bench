# Bankruptcy terminal freeze — audit index

Audit of FarmBench under the lens: **bankruptcy freezes settlement and blocks post-termination calls identically in snapshots, dispatcher and scoring**.
Source prompt: `prompts/extra-prompts/integrity/13-bankruptcy-terminal-freeze-farmer.md`.

Method: static audit only. Per the runner brief, no tests, benchmarks or long season simulations were run; no live model provider was called.
Every finding is backed by a file/symbol pair plus its live-caller chain (or a dead-caller observation). The fixed-seed `--seed 1`
probe is replaced in stage 8 by a file/symbol-level trace of the same path, which the prompt allows.

## Verdict

The bankruptcy *mark* is a single authority and it propagates correctly to the snapshot and to scoring: `bankruptcyReason`
(`src/farmbench/engine/scoring.ts`) is consulted by `endPhase`, `snapshot`, `buildObservation` and the dispatcher, and
`scoreFarmRun` overrides a caller-supplied `completed` outcome. The bankruptcy *terminal path* is not clean, however:

- A provider attempt that goes bankrupt before its last horizon day cannot end as `bankrupt`. The day loop's bankruptcy
  test is an empty-tool-list check, and terminal-safe reads keep that list non-empty, so the attempt ends as
  `round_budget` (stage 4/8).
- That produces a manifest with `score.outcome: 'bankrupt'` plus a failure class, which the result-record validator
  rejects. In the managed path the attempt is rewritten as `harness_error`; in the unmanaged path season-report
  construction throws (stage 7/8).
- Settlement is frozen only at tick boundaries. A loan default recorded early in the Night does not stop the remaining
  Night passes, and the terminal-settlement posting is advisory-only (stage 3).

## Stage documents

| # | Stage | Status | Document |
|---|-------|--------|----------|
| 1 | Orientation — is terminal/bankrupt status visible? | PARTIAL | [01-orientation.md](01-orientation.md) |
| 2 | Trigger — `bankruptcyReason` surfaced? | WORKS (authority) / PARTIAL (surfacing) | [02-trigger.md](02-trigger.md) |
| 3 | Settlement freeze | PARTIAL | [03-settlement-freeze.md](03-settlement-freeze.md) |
| 4 | Dispatcher block (`isTerminatedCallBlocked`) | WORKS (block) / PARTIAL (precedence) | [04-dispatcher-block.md](04-dispatcher-block.md) |
| 5 | Snapshot freeze | WORKS (snapshot/score) / PARTIAL (finance readouts) | [05-snapshot-freeze.md](05-snapshot-freeze.md) |
| 6 | Caller override probe | WORKS (`scoreFarmRun`) / Low bypasses | [06-caller-override-probe.md](06-caller-override-probe.md) |
| 7 | Consistency probe | PARTIAL / BROKEN (classification) | [07-consistency-probe.md](07-consistency-probe.md) |
| 8 | Evidence and settlement | BROKEN (terminal outcome); freeze holds at tick boundary | [08-evidence-settlement.md](08-evidence-settlement.md) |

## Findings summary

Full detail and exact fixes: [findings-and-fixes.md](findings-and-fixes.md).

| Severity | Count | IDs |
|----------|-------|-----|
| Critical | 1 | BT-01 |
| High | 1 | BT-02 |
| Medium | 6 | BT-03, BT-04, BT-05, BT-06, BT-07, BT-08 |
| Low | 4 | BT-09, BT-10, BT-11, BT-12 |

Headline findings:

- **BT-01 (Critical)** — bankrupt provider attempts degrade to `round_budget`; the `bankrupt` day outcome is unreachable.
- **BT-02 (High)** — a `bankrupt` score carrying a failure class is rejected by `validateRunResultRecord`, turning bankruptcy into `harness_error` or a report crash.
- **BT-03 (Medium)** — post-default settlement continues inside the declaring Night.
- **BT-04 (Medium)** — `terminalSettlementPosting` returns ledger entries that are never applied; the liquidation-window gate has no live caller.
- **BT-05 (Medium)** — dispatcher guard precedence differs from the documented order (`PHASE_NOT_ALLOWED` before `BANKRUPT`).
- **BT-06 (Medium)** — terminal finance readouts (`get_insolvency_status`, `get_lender_status`) publish holding NAV while snapshot/observation/scoring publish forced NAV.
- **BT-07 (Medium)** — bankruptcy reason is absent from the observation/prompt; the forced-window deadline is appended last and truncated at eight.
- **BT-08 (Medium)** — the forced-window deadline names `sell_spot` as enabling tool even when bankruptcy already blocks it.

## Evidence conventions

- `path.ts#symbol` names a source symbol; line ranges are given inline.
- "Chain:" lists live callers from the surface down to the effect.
- Test files are cited as evidence only; no test was executed.
