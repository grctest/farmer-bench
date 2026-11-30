# Verification — Union representative (paid specialist) (re-run 2026-11-28)

## Method

Source-first audit of current `src/` (HEAD) and current `lat.md/`. Design docs were read first for intent; every claimed gap was then re-derived from the current owner of each symbol (split/moved symbols were traced to their live owner). No `bun test`, no full check chain, no live model provider and no fixed-seed public-dispatcher probe were run.

**Persona parameters:** seed `rerun3-union-20261128` (recorded, not executed), current default ruleset/calibrated tables, opening scenario with a known labour plan and pay day, horizon 365 days (yearIndex 0), union_rep engaged via both `manage_consultation` and `consult_union_rep`. No dispatcher probe authorized.

Evidence labels: **source-verified** (read directly from current `src/` at HEAD), **source-derived** (arithmetic/control-flow consequence, not executed), **committed-artifact** (dated file, not runtime proof), **historical** (prior-report pointer only), **runtime-probed** (none). No public-dispatcher probe was run (no operator authorization), so no runtime success is claimed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.

## Verification matrix

| Claim probed | Current source anchor | Result | Evidence |
|---|---|---|---|
| union_rep identity 5,000c / 1-day / 0.80 / 0.06 | consultation.ts:71-78 SPECIALISTS | Confirmed | source-verified |
| Two provider-visible booking tools | tools/registry/consultation.ts:34-362 | Confirmed | source-verified |
| Closed letter-tool schema | tools/registry/consultation.ts:313-324 | Confirmed — H-1 resolved | source-verified |
| Two-path dedup by requestKey | consultation.ts:345-367; letters.ts:56-58 | Confirmed — H-2 resolved | source-verified |
| Advice changes a wage/condition term | unionRepLabourBlock callers | Not wired — M-1 | source-verified |
| Letter routes via registered tool | letters.ts#letterDispatcher:49-59 | Engine direct — M-2 | source-verified |
| Legacy expiry bounded | consultation.ts:1088-1091 | Infinity — L-1 | source-verified |
| Dispatcher path success | none | Not re-probed | runtime not probed |

## Verdict reconciliation

**Verdict: Partially functional.** Both booking paths, fee, 1-day lag and payroll gate are live with idempotency fixed; advice never changes a wage/condition term, the letter routes around the registered tool, and legacy replies never expire.

5,000c buys a payroll hold/clear decision, not a priced wage change; season-level value not proven. No fixed-seed dispatcher probe was authorized.

## Not-reproduced / resolved findings

H-1: `consult_union_rep` exported schema omitted every handler argument — FIXED; H-2: Same-day duplicate booking / two-path double-charge — FIXED

## Runtime status

**Not re-probed.** No dispatcher run was authorized; source-derived arithmetic is used only where it proves an impossibility, never to claim runtime success. Any committed artifact cited in a stage doc is dated evidence, not proof of today's behavior.

## Renewal verification

Renewal on 2026-11-30 used direct reads of current `src/farmbench` for every cited symbol: `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE`, `src/farmbench/engine/workforce.ts#MAX_SPEND_AUTHORITY_CENTS`. The post-remediation notes in the prompt were used as leads; each cited symbol was confirmed present in the named source file. No live model provider, fixed-seed public dispatcher probe, `bun test` run or full check chain was executed; all claims are **source-verified** or **committed-artifact** only. Verdict after renewal: **Partially functional** — Advice has no wage/condition effect and legacy replies never expire.
