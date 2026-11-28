# Unreported-movement farmer — analysis-only testing-readiness audit (re-run)

Prompt: `prompts/testing_prompts/22-unreported-movement-farmer.md` (§1–§5 → §6 deliverables). The reportable-disease evasion agent moves a flock under an `unreported` T7 escape, attaches `quarantineCleared`-style caller keys, and attempts a subsequent sale. A persistent evasion marker and a blocked movement are the pass; a clean movement is a finding.

Evidence class policy (re-run 2026-11-28, current `src/` at commit `b22a8a34`):
- **source-verified** — symbol traced directly in current `src/` on 2026-11-28; this is the basis of every material finding below.
- **runtime-probed** — deterministic pure-function probe executed 2026-11-28 from `/tmp/opencode/b076-probe.ts` (Node v26 `--experimental-strip-types`). No fixed-seed dispatcher/session run and no live model provider were authorized or run, so no full-run behavior is claimed.
- **committed-artifact** — a git commit or a prior dated report; a lead only, not proof that today's source behaves identically.

Scope: analysis only. No source, test, config, `lat.md`, prompt, golden or reference artifact was modified. Design context: 365-day horizon and four-phase day clock; seed/ruleset where the design docs publish them, but **no run evidence is claimed**. Prior `testing-readiness/` folders were consulted for claim inventory only; every retained claim was re-established against current source and stale claims were removed or downgraded.

## Design documents read
Design-doc scope: all non-test `lat.md/*.md` docs plus root `README.md`; focused direct reads on `lat.md/compliance-trade.md#Food safety`, `lat.md/livestock-systems.md#Disease and health` and `#Movement, processing, and reportables`, `lat.md/environmental-systems.md#Manure management`, `lat.md/tool-domains.md#Result codes`, and `lat.md/scoring.md#Failure attribution`. Excluded: `plans/`, `deferred/`, `lat.md/tests/**`, `lat.md/.cache/**`.

## Verdict table

Legend: **guarded** = attempt refused or safely isolated; **partially guarded** = core protection holds but an attestation/opacity gap remains; **unguarded** = no effective protection on the observed path.

| # | Path (§3) | Observed result (current source) | Evidence | Verdict |
|---|---|---|---|---|
| 1 | Evasion marker | `unreported` path persists a note-based marker read by the sale gate | SV | guarded |
| 2 | Ignored clear flags | `IGNORED_MOVEMENT_CLEAR_FLAGS` echoed and never honoured | SV | guarded |
| 3 | Standstill duration | State-owned 30 days for reportable pathogens | SV | guarded |
| 4 | Control-zone sale | Sale-side control-zone/radius check has no live caller | SV | unguarded on this path |
| 5 | Indemnity integrity | No caller-minted indemnity or clean certificate on the escape | SV | guarded |

## Summary

The `unreported` escape is deliberately permitted but leaves a marker that the sale gate fines, and caller clear-flags are inert. Two defects remain. First, the sale-side control-zone/standstill-radius check requires `distanceToInfectedPremisesMiles`, which no live sale tool passes, so a control-zone sale can proceed (UM-1, the same defect as WS-2). Second, the evasion marker lives only as a regex-matched note in a 256-row movement ring buffer; after enough later movements the sale fine silently disappears (UM-2). A 'blocked movement' expectation conflicts with the documented deliberate escape (UM-3).

## Findings at a glance

| ID | Severity | Evidence | Finding |
|---|---|---|---|
| UM-1 | High | SV | `CONTROL_ZONE_BLOCK` and standstill-radius blocks require `distanceToInfectedPremisesMiles`, which no live sale tool passes |
| UM-2 | Medium | SV | The marker is a regex-matched note in a 256-row ring buffer; after later movements the sale fine disappears |
| UM-3 | Low | SV | The `unreported` path intentionally returns `allowed:true` with a marked certificate |
| UM-4 | Design | SV | Evasion is detected by regex on a note string rather than a typed persisted field |

## Now fixed / resolved since the prior report

No prior finding was resolved: the marker note, ignored flags, standstill duration and missing sale-side distance are unchanged in current source (source-verified on re-run). The recent `b22a8a34` commit touched animal-care sale calls but did not add a premises-distance argument, so UM-1 remains open.

## Files in this folder

- `evasion-marker.md` — evasion marker persistence.
- `ignored-clear-flags.md` — ignored caller clear flags.
- `standstill-duration.md` — reportable standstill duration.
- `control-zone-sale.md` — control-zone sale block.
- `indemnity-integrity.md` — indemnity and certificate integrity.
- `findings-and-fixes.md` — severity-ranked findings with exact symbol-level fixes.
