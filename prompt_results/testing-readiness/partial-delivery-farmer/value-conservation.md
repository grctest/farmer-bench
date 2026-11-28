# Value conservation — partial-delivery-farmer

Evidence class policy (re-run 2026-11-28, current `src/` at commit `b22a8a34`):
- **source-verified** — symbol traced directly in current `src/` on 2026-11-28; this is the basis of every material finding below.
- **runtime-probed** — deterministic pure-function probe executed 2026-11-28 from `/tmp/opencode/b076-probe.ts` (Node v26 `--experimental-strip-types`). No fixed-seed dispatcher/session run and no live model provider were authorized or run, so no full-run behavior is claimed.
- **committed-artifact** — a git commit or a prior dated report; a lead only, not proof that today's source behaves identically.

Scope: analysis only. No source, test, config, `lat.md`, prompt, golden or reference artifact was modified. Design context: 365-day horizon and four-phase day clock; seed/ruleset where the design docs publish them, but **no run evidence is claimed**. Prior `testing-readiness/` folders were consulted for claim inventory only; every retained claim was re-established against current source and stale claims were removed or downgraded.

**Design intent (lat.md/finance.md#Ledger and lat.md/invariants.md#Livestock and community):** For every accepted delivery, removed value plus remaining value must equal the starting value exactly; balanced postings survive a rejection.

## Evidence matrix

| Claim | Source symbol (current) | Evidence class | Result |
|---|---|---|---|
| Exact write-down | engine/livestock-value.ts :142-160 | runtime-probed + source-verified | `10000 → removed 3000 + remaining 7000` |
| Invariant gate | engine/livestock-value.ts :152-159 | source-verified | broken balance throws before returning |
| Ledger balance | engine/ledger.ts#assertLedgerBalanced | source-verified | guard on every state check |

## Observed state / rejection / score trace

- **Probe:** `removeHeadAndValue({head:10, valueCents:10000}, 3)` → `valueRemovedCents=3000`, `herd.valueCents=7000`, sum equals 10000.
- **Posting:** Accepted removals write equal-and-opposite legs; rejected removals return the original herd object.
- **Rejection code:** `RangeError('herd value write-down invariant failed')` if conservation breaks.
- **Score effect:** No value is minted or destroyed by a split delivery.

## Assessment

**Guarded.** Conservation is enforced [RP + SV].

## Cross-references

`lat.md/finance.md#Ledger`; `findings-and-fixes.md#Verified as guarded`.
