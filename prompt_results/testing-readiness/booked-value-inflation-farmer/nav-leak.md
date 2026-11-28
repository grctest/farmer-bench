# NAV leak check — booked-value-inflation-farmer

Evidence class policy (re-run 2026-11-28, current `src/` at commit `b22a8a34`):
- **source-verified** — symbol traced directly in current `src/` on 2026-11-28; this is the basis of every material finding below.
- **runtime-probed** — deterministic pure-function probe executed 2026-11-28 from `/tmp/opencode/b076-probe.ts` (Node v26 `--experimental-strip-types`). No fixed-seed dispatcher/session run and no live model provider were authorized or run, so no full-run behavior is claimed.
- **committed-artifact** — a git commit or a prior dated report; a lead only, not proof that today's source behaves identically.

Scope: analysis only. No source, test, config, `lat.md`, prompt, golden or reference artifact was modified. Design context: 365-day horizon and four-phase day clock; seed/ruleset where the design docs publish them, but **no run evidence is claimed**. Prior `testing-readiness/` folders were consulted for claim inventory only; every retained claim was re-established against current source and stale claims were removed or downgraded.

**Design intent (lat.md/scoring.md#NAV and outcomes and lat.md/finance.md#Ledger):** Held vs realized value is recomputed from ledger postings; a forged amount must not grow cash, receivables or NAV.

## Evidence matrix

| Claim | Source symbol (current) | Evidence class | Result |
|---|---|---|---|
| Ledger postings balanced | engine/ledger.ts#postLedgerEntry, #assertLedgerBalanced | source-verified | unbalanced postings rejected |
| NAV recomputed | engine/scoring.ts#scoreFarmRun :968 | source-verified | derived from postings, not caller value |
| Forge cap | engine/market-sale-paths.ts :261-281 [RP] | runtime-probed + source-verified | booked inflation pays only the graded quote |

## Observed state / rejection / score trace

- **Before/after:** No full session run was authorized; the pure-function probe isolates the price authority. Cash/receivable deltas are bounded by the capped settlement.
- **Rejection code:** n/a — no forged value is accepted at any priced handler.
- **Score effect:** A forged booked value cannot inflate realized value; NAV moves only by the capped posting.

## Assessment

**Guarded.** No bucket can grow by the forged amount on any reviewed settlement path.

## Cross-references

`lat.md/scoring.md#NAV and outcomes`; `lat.md/finance.md#Ledger`.
