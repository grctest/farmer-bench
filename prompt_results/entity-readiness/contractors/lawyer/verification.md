# Verification — Lawyer (paid specialist) (re-run 2026-11-28)

## Method

Source-first audit of current `src/` (HEAD) and current `lat.md/`. Design docs were read first for intent; every claimed gap was then re-derived from the current owner of each symbol (split/moved symbols were traced to their live owner). No `bun test`, no full check chain, no live model provider and no fixed-seed public-dispatcher probe were run.

**Persona parameters:** seed `rerun3-law-20261128` (recorded, not executed), current default ruleset/calibrated tables, opening scenario with a known counterparty and contract terms, horizon 365 days (yearIndex 0), lawyer engaged for contract topic. No dispatcher probe authorized.

Evidence labels: **source-verified** (read directly from current `src/` at HEAD), **source-derived** (arithmetic/control-flow consequence, not executed), **committed-artifact** (dated file, not runtime proof), **historical** (prior-report pointer only), **runtime-probed** (none). No public-dispatcher probe was run (no operator authorization), so no runtime success is claimed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.

## Verification matrix

| Claim probed | Current source anchor | Result | Evidence |
|---|---|---|---|
| Lawyer identity 30,000c / 6-day / 0.84 / 0.03 / no conflict | consultation.ts:63-70 SPECIALISTS | Confirmed | source-verified |
| Verdict state-derived and persisted | consultation.ts:119-128,597-599 | Confirmed | source-verified |
| Verdict gates sale outlets | markets.ts:139,580,773; market-channels.ts:371 | Confirmed — LAW-05 resolved | source-verified |
| All sale outlets gated | markets-specialty.ts; markets-tool-sell-spot.ts | Not gated — LAW-06 | source-verified |
| Ready-reply advisory alert | consultation.ts:1251-1271 | Absent — S-03 | source-verified |
| Cancellation fee receipt | consultation.ts:1312-1348 | Silent forfeiture — S-04 | source-verified |
| Documented request name provider-visible | registry/consultation.ts:29-31 | Alias only — S-01 | source-verified |
| Dispatcher path success | none | Not re-probed | runtime not probed |

## Verdict reconciliation

**Verdict: Partially functional.** Contract-review verdict, fee and lag are live and now gate several sale outlets; naming, ready alerts, silent forfeiture on cancel and two un-gated outlets remain.

30,000c buys a review that can hold a sale until rebooked; season-level value is not proven by a single seed. No fixed-seed dispatcher probe was authorized.

## Not-reproduced / resolved findings

LAW-05: Contract-review verdict bound to one outlet only — now multi-outlet; S-02: Booking standing granted at request is now reversed on cancellation

## Runtime status

**Not re-probed.** No dispatcher run was authorized; source-derived arithmetic is used only where it proves an impossibility, never to claim runtime success. Any committed artifact cited in a stage doc is dated evidence, not proof of today's behavior.

## Renewal verification

Renewal on 2026-11-30 used direct reads of current `src/farmbench` for every cited symbol: `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE`, `src/farmbench/engine/consultation.ts#contractReviewBlock`. The post-remediation notes in the prompt were used as leads; each cited symbol was confirmed present in the named source file. No live model provider, fixed-seed public dispatcher probe, `bun test` run or full check chain was executed; all claims are **source-verified** or **committed-artifact** only. Verdict after renewal: **Partially functional** — LAW-06 residual un-gated outlets and silent forfeiture on cancellation remain open.
