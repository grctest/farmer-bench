# Movement-certificate farmer — agent-readiness v6 (current-source re-audit)

## Overall verdict: Partially functional

The everyday movement log is live: `manage_livestock action=movement` issues permits and appends records, the 256-record cap retains the earliest purchase row, certificates gate sales through the authoritative sale gate, and standstill/quarantine orders block movement and sales. Two Medium gaps remain: a duplicated movement cap constant with no caller (MV-01), and no public verification action that actually samples movement records (MV-02). Prior concerns about caller clear-flags/certificate drift and rollover erasing certificates were resolved/refuted. **Source-only** audit; no runtime success claimed.

- **Technical support:** Partially functional — movement/certificate/sale interplay executes; cap ownership and verification sampling are incomplete.
- **Economic viability:** Not verifiable — no movement-compliance lens in the committed counterfactual set.

## Scope and run parameters

Persona: compliant mover logging arrivals/departures/pasture moves, issuing certificates before sales, respecting caps and standstills. Out of scope: disease response, breeding, feeding, price strategy. Seed would be `--seed 1`; ruleset `standard`; opening: default livestock opening; horizon 365 days. **No probe run — runtime not re-probed.**

## Method and evidence labels

Current `lat.md/` implementation-map docs, root `README.md`/`CHANGELOG.md`, and current `src/` registry, dispatcher, livestock-movements, cohorts, reportable, sale-gate, chain-audit, verification, observe and invariant symbols were read directly. Prior findings were leads only. No `bun test`, check chain, CLI, provider or probe. Labels: **source-verified**, **committed-artifact**, **historical**; no **runtime-probed**.

## Severity counts (current open)

| Critical | High | Medium | Low |
|---|---|---|---|
| 0 | 0 | 2 | 1 |

## Stage documents

| # | Stage | Verdict | Document |
|---|---|---|---|
| 1 | Orientation | Fully functional | [stage-1-orientation.md](stage-1-orientation.md) |
| 2 | Logging and certificates | Fully functional | [stage-2-logging-and-certificates.md](stage-2-logging-and-certificates.md) |
| 3 | Arrival discipline | Fully functional | [stage-3-arrival-discipline.md](stage-3-arrival-discipline.md) |
| 4 | Standstill and quarantine | Fully functional | [stage-4-standstill-and-quarantine.md](stage-4-standstill-and-quarantine.md) |
| 5 | Verification | Partially functional | [stage-5-verification.md](stage-5-verification.md) |
| 6 | Sale interplay | Fully functional | [stage-6-sale-interplay.md](stage-6-sale-interplay.md) |
| 7 | Profit and repeatability | Not verifiable | [stage-7-profit-and-repeatability.md](stage-7-profit-and-repeatability.md) |

## Top open issues

- **MV-01 (Medium):** `MOVEMENT_RECORD_CAP=256` in `livestock-cohorts.ts:69` has no caller; `HERD_MOVEMENT_CAP=256` in `livestock-movements.ts:39` is live.
- **MV-02 (Medium):** no public verification action samples movement records; `evaluateVerificationCheck` is only reached by scheduler work-order verification.
- **MV-04 (Low):** no documented-move/legal-sale counterfactual.

## Now-fixed / refuted since prior audits

- Prior MV-03 "caller clear flags and `certificateId` ignored in two modules": **resolved** — one exported `IGNORED_MOVEMENT_CLEAR_FLAGS` (`livestock-movements.ts:68`) feeds `ignoredMovementArgs:81`, and the follow-up handler ignores `certificateId` explicitly (`registry-livestock-followups.ts:149-150`).
- Prior "rollover erases the earliest purchase row/certificate": **refuted** — `appendHerdMovement` retains earliest rows when slicing to `HERD_MOVEMENT_CAP` (`livestock-movements.ts:147,160`).
- Prompt concern about `get_chain_audit` availability: **resolved** — registered/projected at `foundation.ts:144,903-904`.

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).

## Renewal (current source, 2026-11-30)

**Current verdict: Partially functional.** Re-audited against current `src/farmbench` (post-remediation working tree); earlier dates/commit metadata above are **historical** and prior status was never inherited.

**Core gaps (current):** Open findings: Medium 1, Low 1. Resolved since prior audit: MV-01.

Runtime behavior was not re-probed; economic viability is not verifiable from source alone. Resolved findings and their exact closing symbols are listed in `findings-and-fixes.md`; the stage verdicts in the index above were renewed against current `src/`.
