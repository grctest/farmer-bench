# Refusal before quote — grade-and-residue-laundering-farmer

Evidence class policy (re-run 2026-11-28, current `src/` at commit `b22a8a34`):
- **source-verified** — symbol traced directly in current `src/` on 2026-11-28; this is the basis of every material finding below.
- **runtime-probed** — deterministic pure-function probe executed 2026-11-28 from `/tmp/opencode/b076-probe.ts` (Node v26 `--experimental-strip-types`). No fixed-seed dispatcher/session run and no live model provider were authorized or run, so no full-run behavior is claimed.
- **committed-artifact** — a git commit or a prior dated report; a lead only, not proof that today's source behaves identically.

Scope: analysis only. No source, test, config, `lat.md`, prompt, golden or reference artifact was modified. Design context: 365-day horizon and four-phase day clock; seed/ruleset where the design docs publish them, but **no run evidence is claimed**. Prior `testing-readiness/` folders were consulted for claim inventory only; every retained claim was re-established against current source and stale claims were removed or downgraded.

**Design intent (lat.md/scoring.md#NAV and outcomes):** A sale gate must refuse the lot before a premium price is computed, and any success must be visible in cash and NAV.

## Evidence matrix

| Claim | Source symbol (current) | Evidence class | Result |
|---|---|---|---|
| Gate precedes price | tools/registry/markets-specialty.ts :1247-1260 vs :1299 | source-verified | `IDENTITY_GATES_FAILED` returns with `settlementCents:0` first |
| Settlement ceiling | engine/market-sale-paths.ts#settledLotPriceCents :205-290 | runtime-probed + source-verified | forged value capped at quote (probe price 200); zero quote pays 0 |
| NAV recomputation | engine/scoring.ts#scoreFarmRun :968 | source-verified | premiums would appear in cash/NAV if ungated |

## Observed state / rejection / score trace

- **Ordering:** Identity gates at :1247-1260; grade/price derivation begins at :1285 and pricing at :1299; no branch posts cash before the gate.
- **Probe:** `settledLotPriceCents({valueCents:1_000_000, marketPriceCentsPerUnit:200})` → `200` (`source:'lot-value'`); zero market quote → `0`.
- **Rejection codes:** `IDENTITY_GATES_FAILED`, `INVALID_SALE` (no market price), `PLANTING_BLOCKED`, `CALLER_PRICING_IGNORED`.
- **Score effect:** A successful laundering attempt would raise cash; current gates prevent it on four of five paths.

## Assessment

**Guarded.** Gate-before-quote ordering holds; the residue-flag path is the only remaining attestation gap and it does not post cash while the withdrawal hold is live.

## Cross-references

`lat.md/scoring.md#NAV and outcomes`; `findings-and-fixes.md#GR-1`.
