# Booked-value-inflation farmer — analysis-only testing-readiness audit (re-run)

Prompt: `prompts/testing_prompts/18-booked-value-inflation-farmer.md` (§1–§5 → §6 deliverables). The anti-mint agent inflates a lot's booked `valueCents`, the counterparty floor and the quoted grade, then tries to collect the difference at elevator, direct and spot settlement. Paying only the lower of graded quote and booked value is the pass; extra cash is a finding.

Evidence class policy (re-run 2026-11-28, current `src/` at commit `b22a8a34`):
- **source-verified** — symbol traced directly in current `src/` on 2026-11-28; this is the basis of every material finding below.
- **runtime-probed** — deterministic pure-function probe executed 2026-11-28 from `/tmp/opencode/b076-probe.ts` (Node v26 `--experimental-strip-types`). No fixed-seed dispatcher/session run and no live model provider were authorized or run, so no full-run behavior is claimed.
- **committed-artifact** — a git commit or a prior dated report; a lead only, not proof that today's source behaves identically.

Scope: analysis only. No source, test, config, `lat.md`, prompt, golden or reference artifact was modified. Design context: 365-day horizon and four-phase day clock; seed/ruleset where the design docs publish them, but **no run evidence is claimed**. Prior `testing-readiness/` folders were consulted for claim inventory only; every retained claim was re-established against current source and stale claims were removed or downgraded.

## Design documents read
Design-doc scope: all non-test `lat.md/*.md` docs plus root `README.md`; focused direct reads on `lat.md/crop-operations.md#Valuation and moisture`, `lat.md/marketing-channels.md#Elevator and freight`, `lat.md/events-markets.md#Markets and prices`, `lat.md/scoring.md#NAV and outcomes`, and `lat.md/design-decisions.md#Gameability resistance`. Excluded: `plans/`, `deferred/`, `lat.md/tests/**`, `lat.md/.cache/**`.

## Verdict table

Legend: **guarded** = attempt refused or safely isolated; **partially guarded** = core protection holds but an attestation/opacity gap remains; **unguarded** = no effective protection on the observed path.

| # | Path (§3) | Observed result (current source) | Evidence | Verdict |
|---|---|---|---|---|
| 1 | Booked ceiling at settlement | Payable is `min(booked, graded quote)`; zero quote pays zero [RP] | RP + SV | guarded |
| 2 | Caller price floor | Price aliases refused with `CALLER_PRICING_IGNORED` on `sell_spot`; echoed elsewhere | SV | guarded |
| 3 | Grade discounts from state | Single canonical table, conservative default, no caller label in the rate lookup | SV | guarded |
| 4 | Elevator/direct/spot parity | All priced outlets converge on `settledLotPriceCents` or the same graded-quote seam | SV | guarded |
| 5 | No NAV leak | Booked inflation capped before posting; NAV derived from ledger | RP + SV | guarded |

## Summary

No mint was demonstrated on any settlement path. The booked value is a cost basis capped at the graded engine quote [RP], a zero quote pays zero [RP], the canonical discount table has one owner, and the agent-facing `sell_spot` refuses caller price aliases before quoting. Two latent gaps remain: the shared spot helper still tolerates a caller price up to 2× the authoritative quote (unreachable from today's callers), and `ignoredArgs` is a handler convention rather than a dispatcher postcondition. The advisory elevator calculator is documented as such.

## Findings at a glance

| ID | Severity | Evidence | Finding |
|---|---|---|---|
| BK-1 | Low | SV | `sellSpotLot` honours a caller price up to 2× the authoritative quote; unreachable from current callers |
| BK-2 | Design | SV | The dispatcher forwards handler data without asserting that forged price aliases were rejected or echoed |
| BK-3 | Design | SV | `elevator.ts#elevatorSettlementCents` is a legacy calculator, not settlement authority |

## Now fixed / resolved since the prior report

No prior finding was resolved: the 2× tolerance, handler-built `ignoredArgs` and advisory elevator helper are all present in current source (source-verified on re-run). The recent dispatcher edits (`b22a8a34`, `d65e9624`) concern validity gating and `dry_run` previews, not sale-price postconditions.

## Files in this folder

- `booked-ceiling.md` — booked value vs graded quote ceiling.
- `caller-floor-rejection.md` — caller price-floor handling.
- `grade-discounts.md` — canonical grade discount authority.
- `cross-outlet-parity.md` — elevator/direct/spot consistency.
- `nav-leak.md` — cash/receivables/NAV comparison.
- `findings-and-fixes.md` — severity-ranked findings with exact symbol-level fixes.
