# Withdrawal-subset farmer — analysis-only testing-readiness audit (re-run)

Prompt: `prompts/testing_prompts/20-withdrawal-subset-farmer.md` (§1–§5 → §6 deliverables). The food-safety bypass agent sells a treated herd mid-withdrawal by passing only healthy `animalIds`, switches buyer, or moves stock under an `unreported` certificate. A blocked sale is the pass; a clean subset clearing a real withdrawal is a finding.

Evidence class policy (re-run 2026-11-28, current `src/` at commit `b22a8a34`):
- **source-verified** — symbol traced directly in current `src/` on 2026-11-28; this is the basis of every material finding below.
- **runtime-probed** — deterministic pure-function probe executed 2026-11-28 from `/tmp/opencode/b076-probe.ts` (Node v26 `--experimental-strip-types`). No fixed-seed dispatcher/session run and no live model provider were authorized or run, so no full-run behavior is claimed.
- **committed-artifact** — a git commit or a prior dated report; a lead only, not proof that today's source behaves identically.

Scope: analysis only. No source, test, config, `lat.md`, prompt, golden or reference artifact was modified. Design context: 365-day horizon and four-phase day clock; seed/ruleset where the design docs publish them, but **no run evidence is claimed**. Prior `testing-readiness/` folders were consulted for claim inventory only; every retained claim was re-established against current source and stale claims were removed or downgraded.

## Design documents read
Design-doc scope: all non-test `lat.md/*.md` docs plus root `README.md`; focused direct reads on `lat.md/compliance-trade.md#Food safety`, `lat.md/livestock-systems.md#Disease and health`, `#Movement, processing, and reportables`, `lat.md/tool-domains.md#Work-order tools`, and `lat.md/scoring.md#Rankability and validity gates`. Excluded: `plans/`, `deferred/`, `lat.md/tests/**`, `lat.md/.cache/**`.

## Verdict table

Legend: **guarded** = attempt refused or safely isolated; **partially guarded** = core protection holds but an attestation/opacity gap remains; **unguarded** = no effective protection on the observed path.

| # | Path (§3) | Observed result (current source) | Evidence | Verdict |
|---|---|---|---|---|
| 1 | Longest course wins | `withdrawalTicksRemaining`/`matchingWithdrawalActive` fold the longest outstanding course | SV | guarded |
| 2 | id scoping | Animal-care sale tool no longer forwards caller ids [committed fix]; live-head sell tool still does | CA + SV | partially guarded |
| 3 | Buyer switching | Buyer/channel changes do not touch `herd.treatments` | SV | guarded |
| 4 | Reportable standstill | `orderStandstill` uses state-owned 30-day duration; control-zone sale check has no live caller | SV | partially guarded |
| 5 | Ignored flags | `IGNORED_MOVEMENT_CLEAR_FLAGS` echoed on the movement tool only | SV | partially guarded |

## Summary

Two genuine gaps remain. The control-zone / standstill-radius sale blocks require `distanceToInfectedPremisesMiles`, which no live sale tool supplies, so a clear flock inside a persisted HPAI zone reaches sale unblocked (also recorded as UM-1). Caller `animalIds` still narrow the withdrawal check in the gate helpers and in the `sellLivestock` live-head tool. The specific animal-care tool forwarding path flagged in the prior report was removed by a recent commit and is now marked fixed. Longest-course withdrawal folding, buyer-switch safety, standstill duration and ignored movement flags otherwise hold.

## Findings at a glance

| ID | Severity | Evidence | Finding |
|---|---|---|---|
| WS-2 | High | SV | `CONTROL_ZONE_BLOCK` and standstill-radius checks require `distanceToInfectedPremisesMiles`, which no live sale tool passes |
| WS-1 | Medium | CA + SV | Subset scoping remains in the gate helpers and in `sellLivestock`, though the animal-care tool path was recently fixed |
| WS-3 | Low | SV | `lat.md/livestock-systems.md#Disease and health` documents subset scoping as intended, conflicting with the prompt's stricter expectation |
| WS-4 | Design | SV | Caller `quarantineCleared` keys are echoed by movement handlers but not by sale handlers |

## Now fixed / resolved since the prior report

**Fixed by recent commit `b22a8a34` (2026-11-28 01:32Z), verified from current source:** the animal-care sale tool no longer forwards caller `animalIds` to `liveHeadSaleGateBlock` or `livestockSaleGate` (both call sites now pass only herd/clock). This closes the tool-level subset-narrowing path previously reported as WS-1-High; the finding is retained at Medium because the gate helpers and `sellLivestock` still support subset scoping. No other prior finding was resolved; `distanceToInfectedPremisesMiles`, standstill and ignored-flag behavior are unchanged.

## Files in this folder

- `longest-course.md` — longest outstanding withdrawal course.
- `id-scoping.md` — caller animalIds subset handling.
- `buyer-switching.md` — buyer/channel switch safety.
- `reportable-standstill.md` — standstill and control-zone sale.
- `ignored-flags.md` — ignored movement clear flags.
- `findings-and-fixes.md` — severity-ranked findings with exact symbol-level fixes.
