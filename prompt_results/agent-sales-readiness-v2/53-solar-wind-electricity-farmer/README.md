# The solar-wind-electricity farmer — agentic-readiness re-audit (sales lens)

**Verdict: mechanics live and runtime-probed; season evidence is a proxy.** Conversion, weather-derived settlement, cash posting and decommission payment are reachable through `diversificationToolEntries`. The flat-regardless-of-weather suspicion is stale: the live quote consumes seeded season solar/wind subject to a 40% contracted floor.

## Scope and method
Read root `README.md` and all non-test `lat.md/` docs (no `plans/`, `deferred/`, `lat.md/tests/**`, `lat.md/.cache/**`), then traced every section-3 stage and every named section-4 symbol to its definition and all callers in current `src/farmbench/`. Every gap was re-verified; findings that the current source no longer supports are marked resolved. The prior "no probe" limitation is closed on this re-run; all ledger deltas below are observed, not inferred.

## Evidence standard (re-run, current source)

Every claim below carries one of three labels:

- **source-verified** — exact `src/farmbench/...` symbol plus its live-caller chain in current `src/` (checked on this re-run, not inherited from the prior sweep).
- **runtime-probed** — a fixed-seed (`--seed 1`) dispatcher or scripted-year probe run on this re-run. The probe harness is `node --import /tmp/opencode/register.mjs /tmp/opencode/<probe>.ts`; the loader shims `bun:sqlite` to Node's built-in SQLite and supplies the `Bun` globals used by catalog loading. No workspace source, config, test or golden artifact was modified by the harness, and no live model provider was invoked.
- **committed-artifact** — `docs/reference/scripted-year-baseline.json` read as committed evidence only; the corresponding scenario was also **runtime-probed** again this re-run where noted.

Prior-sweep findings that the current source no longer supports are marked **NOW-FIXED** in `findings-and-fixes.md` and removed from the active severity list. Stale prompt premises are recorded as Info, never as defects.

## Probe commands used on this re-run

- `node --import /tmp/opencode/register.mjs /tmp/opencode/b059-lens53b.ts`
- `node --import /tmp/opencode/register.mjs /tmp/opencode/b059-year.ts`
- `node --import /tmp/opencode/register.mjs /tmp/opencode/b059-year.ts`

## Document index

| Stage | Document | One-line status |
|---|---|---|
| [stage-1-orientation.md](stage-1-orientation.md) | Stage 1 — Orientation — Energy capacity, the seeded weather readout and contract terms are observable before conversion; the native contract-term slice is thin until a site exists. |
| [stage-2-weather-signal.md](stage-2-weather-signal.md) | Stage 2 — Weather signal — Seeded daily solar and wind are genuinely consumed by settlement; the prompt suspicion that revenue is flat regardless of weather is stale, but a 40% contracted floor keeps part of it flat. |
| [stage-3-conversion.md](stage-3-conversion.md) | Stage 3 — Conversion — Conversion is a real capital debit that creates an income-bearing site and a decommission payable; a full-field conversion is unaffordable at seed-1 opening cash unless the agent sizes the site or borrows. |
| [stage-4-economics.md](stage-4-economics.md) | Stage 4 — Economics — Capital, annual revenue, payback, NAV delta and decommission terms are published and consumed on the live path. |
| [stage-5-settlement.md](stage-5-settlement.md) | Stage 5 — Settlement — Revenue is posted once per site-year to cash/other_income; repeat calls and caller price aliases cannot mint a second payment. |
| [stage-6-tools.md](stage-6-tools.md) | Stage 6 — Tools — Conversion and settlement tools are exposed through `diversificationToolEntries` and the dispatcher; there is no caller-price seam to exploit. |
| [stage-7-liability.md](stage-7-liability.md) | Stage 7 — Liability — Decommission really debits cash, but only when the agent explicitly retires the energy enterprise; there is no automatic end-of-life sweep. |
| [stage-8-settlement-and-evidence.md](stage-8-settlement-and-evidence.md) | Stage 8 — Settlement and evidence — The live tool path lands real cash, but the committed 365-day season evidence never exercises energy conversion or settlement. |
| Findings | [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked, source-verified and runtime-probed. |

## Top findings

- F-01 (Medium): the 365-day committed lane never calls an energy tool.
- F-02 (Medium): a 40% contracted floor keeps part of revenue flat.
- F-03 (Low): decommission pays only on explicit all-site retirement.
- F-04 (Low): full-field conversion is unaffordable at opening cash.
