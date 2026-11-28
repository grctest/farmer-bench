# The custom-hire farmer — agentic-readiness re-audit (sales lens)

**Verdict: margin, caps and posting live; cost and timeliness inputs are the defects.** All five suspected helper families have live callers in `record_ancillary_income`/`accept_custom_job`. A new work-evidence gate closes the forged-job seam; the remaining defects are caller-controlled `daysLate`/`completed`, caller-supplied costs, and a wage-only committed lane.

## Scope and method
Read root `README.md` and all non-test `lat.md/` docs (no `plans/`, `deferred/`, `lat.md/tests/**`, `lat.md/.cache/**`), then traced every section-3 stage and every named section-4 symbol to its definition and all callers in current `src/farmbench/`. Every gap was re-verified; findings that the current source no longer supports are marked resolved. The prior "no probe" limitation is closed on this re-run.

## Evidence standard (re-run, current source)

Every claim below carries one of three labels:

- **source-verified** — exact `src/farmbench/...` symbol plus its live-caller chain in current `src/` (checked on this re-run, not inherited from the prior sweep).
- **runtime-probed** — a fixed-seed (`--seed 1`) dispatcher or scripted-year probe run on this re-run. The probe harness is `node --import /tmp/opencode/register.mjs /tmp/opencode/<probe>.ts`; the loader shims `bun:sqlite` to Node's built-in SQLite and supplies the `Bun` globals used by catalog loading. No workspace source, config, test or golden artifact was modified by the harness, and no live model provider was invoked.
- **committed-artifact** — `docs/reference/scripted-year-baseline.json` read as committed evidence only; the corresponding scenario was also **runtime-probed** again this re-run where noted.

Prior-sweep findings that the current source no longer supports are marked **NOW-FIXED** in `findings-and-fixes.md` and removed from the active severity list. Stale prompt premises are recorded as Info, never as defects.

## Probe commands used on this re-run

- `node --import /tmp/opencode/register.mjs /tmp/opencode/b059-probe57.ts`
- `node --import /tmp/opencode/register.mjs /tmp/opencode/b059-year.ts`

## Document index

| Stage | Document | One-line status |
|---|---|---|
| [stage-1-orientation.md](stage-1-orientation.md) | Stage 1 — Orientation — Offers, standing and the enabling tool are published once an offer exists; `capCents` reports booked income, not the cap. |
| [stage-2-offer-gate.md](stage-2-offer-gate.md) | Stage 2 — Offer gate — Only a published offer settles, and custom work now also requires a completed machine-bound harvest work order — the prior forged-work seam is closed. |
| [stage-3-margin.md](stage-3-margin.md) | Stage 3 — Margin — The engine-derived margin basis is posted to cash/net and is not merely displayed. |
| [stage-4-phase-caps.md](stage-4-phase-caps.md) | Stage 4 — Phase caps — Per-phase and season caps are enforced at settlement, with explicit remaining-cap readouts. |
| [stage-5-late-liability.md](stage-5-late-liability.md) | Stage 5 — Late liability — The liability posts to losses, but lateness is still asserted by the caller rather than derived from the work order deadline. |
| [stage-6-standing.md](stage-6-standing.md) | Stage 6 — Standing — The standing hit and dominance guard are live; the guard only notifies while headroom remains. |
| [stage-7-settlement-ticket.md](stage-7-settlement-ticket.md) | Stage 7 — Settlement ticket — Caller-supplied rate/units are ignored but not echoed; caller-supplied costs and lateness are still accepted into the ledger. |
| [stage-8-settlement-and-evidence.md](stage-8-settlement-and-evidence.md) | Stage 8 — Settlement and evidence — The 365-day lane posts wage-only cash and never exercises a custom-work offer or work-order evidence. |
| Findings | [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked, source-verified and runtime-probed. |

## Top findings

- F-01 (High): lateness/completion still caller-asserted.
- F-02 (Medium): four cost fields accept arbitrary caller cents (-36,000c probed).
- F-03 (Medium): the committed lane is wage-only.
- F-04 (Low): `capCents` is mislabeled.
- F-05 (Low): rate/units ignored without an echo.
