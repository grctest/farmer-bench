# Verification — Crop consultant / agronomist

Persona adopted (not probed): fixed seed `farmbench` (the handler fallback when no run seed is supplied), ruleset `standard`, shipped opening farm with at least one non-energy field and cash, horizon 365 days / 4 phases. No dispatcher probe was run and no model provider was called; every material claim is labelled `source-verified`, `committed-artifact`, `runtime-probed`, or `historical`. Runtime success is never claimed from source-only analysis.

## Evidence labels and probe status

- **source-verified** — read directly from current `src/farmbench/**` on 2026-11-27 (this audit). All line numbers are from that read.
- **committed-artifact** — a dated file under `prompt_results/` read only as a prior-report hint; it does not establish current status.
- **runtime-probed** — none. No `bun test`, no full `lat check` chain, no fixed-seed public-dispatcher probe, no live model provider was run (operator authorization for a dispatcher probe was not given).
- **historical** — the 2026-11-25 audit files that previously occupied these folders; superseded by this source-first re-audit.

## What was checked

1. Registry path: `TOOL_REGISTRY` construction (`src/farmbench/tools/registry.ts:578-632`), name uniqueness (`:634-644`), alias resolution (`:673-676`), provider visibility (`:735-738`), schema export (`:801-860`), phase/state availability (`:714-733`), and boundary validation (`src/farmbench/runner/tool-validation.ts:39-71`).
2. Handler → engine → Night → observation → ledger/scoring → invariants: every named helper in the prompt was located with an exact line citation; callers were searched across `src/farmbench/**`.
3. The constants, rate algebra, capacity math, fee/lag/accuracy/bias profiles, caps, and gated effects were re-derived from source rather than copied from the prompt or prior artifacts.
4. Symbols named in the prompt that no longer exist (or are owned by a different module) were recorded as findings, not silently corrected.

## What was NOT established

- No claim about actual dispatcher reachability, provider tool-list delivery, replay success, or a 365-day terminal state is made: those require a fixed-seed run that was not authorized.
- Economic viability is reported as **Not verifiable**: one seed or a reference price cannot establish entity profitability, and no season was run.
- No ledger posting, reputation delta, residue change, ration change, filing, or reply was observed at runtime; all such statements are source-verified structural facts only.

## Source-only impossibilities / structural certainties

- Arithmetic identities (e.g. `0.8 + score/250`, `2500 × (1 + 1.5 × booked²)` capped at 2.5×, `firstWeek + 8` horizons) are source-verified and do not depend on a probe.
- A missing caller for a helper (e.g. `nextWeekWithCapacity` for the till/plant/drill booking path) is a source-verified structural finding.
