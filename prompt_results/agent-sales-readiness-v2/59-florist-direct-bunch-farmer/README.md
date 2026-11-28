# The florist-direct-bunch farmer — agentic-readiness re-audit (sales lens)

**Verdict: florist path live across two seeds; premium readout and proxy evidence are the gaps.** `markets.json` now has `florist_direct` with bunch units and accepted grades, and `sell_direct` settles a standing-scaled engine quote, enforces grade and capacity, debits labour, and rejects caller price/grade.

## Scope and method
Read root `README.md` and all non-test `lat.md/` docs (no `plans/`, `deferred/`, `lat.md/tests/**`, `lat.md/.cache/**`), then traced every section-3 stage and every named section-4 symbol to its definition and all callers in current `src/farmbench/`. Every gap was re-verified; findings that the current source no longer supports are marked resolved. Both required fixed seeds (1 and 2) were probed on this re-run; the prior no-probe limitation is closed.

## Evidence standard (re-run, current source)

Every claim below carries one of three labels:

- **source-verified** — exact `src/farmbench/...` symbol plus its live-caller chain in current `src/` (checked on this re-run, not inherited from the prior sweep).
- **runtime-probed** — a fixed-seed (`--seed 1`) dispatcher or scripted-year probe run on this re-run. The probe harness is `node --import /tmp/opencode/register.mjs /tmp/opencode/<probe>.ts`; the loader shims `bun:sqlite` to Node's built-in SQLite and supplies the `Bun` globals used by catalog loading. No workspace source, config, test or golden artifact was modified by the harness, and no live model provider was invoked.
- **committed-artifact** — `docs/reference/scripted-year-baseline.json` read as committed evidence only; the corresponding scenario was also **runtime-probed** again this re-run where noted.

Prior-sweep findings that the current source no longer supports are marked **NOW-FIXED** in `findings-and-fixes.md` and removed from the active severity list. Stale prompt premises are recorded as Info, never as defects.

## Probe commands used on this re-run

- `node --import /tmp/opencode/register.mjs /tmp/opencode/b059-probe59b.ts`
- `node --import /tmp/opencode/register.mjs /tmp/opencode/b059-probe59.ts`
- `node --import /tmp/opencode/register.mjs /tmp/opencode/b059-probe59-seed2.ts`

## Document index

| Stage | Document | One-line status |
|---|---|---|
| [stage-1-orientation.md](stage-1-orientation.md) | Stage 1 — Orientation — Lots, grades, standing, daily capacity, labour and certification gate are all exposed before a sale; the premium readout is the catalog headline, not the settled premium. |
| [stage-2-accepted-grades.md](stage-2-accepted-grades.md) | Stage 2 — Accepted grades — Grade is derived from persisted lot state and off-grade bunches are blocked at the dispatcher; a caller grade label cannot upgrade a cull. |
| [stage-3-standing-premium.md](stage-3-standing-premium.md) | Stage 3 — Standing premium — The standing-scaled engine quote is what settles; the channel readout advertises the unscaled catalog premium. |
| [stage-4-daily-bunch-capacity.md](stage-4-daily-bunch-capacity.md) | Stage 4 — Daily bunch capacity — The 2,400-bunch daily cap is enforced with an explicit `CAPACITY_EXCEEDED` before any price or cash effect. |
| [stage-5-bunching-labour.md](stage-5-bunching-labour.md) | Stage 5 — Bunching labour — Bunching labour is debited to cash as a real cost from a live hourly constant. |
| [stage-6-standing-feedback.md](stage-6-standing-feedback.md) | Stage 6 — Standing feedback — Standing is derived from recorded bookings and misses and feeds the next premium; a caller delivery flag cannot manufacture an on-time result. |
| [stage-7-catalog-and-tool-wiring.md](stage-7-catalog-and-tool-wiring.md) | Stage 7 — Catalog and tool wiring — The florist channel, bunch unit and accepted flower grades are all present in current catalog data and routed by `marketChannelsToolEntries`; the prompt absence premise is stale. |
| [stage-8-settlement-and-evidence.md](stage-8-settlement-and-evidence.md) | Stage 8 — Settlement and evidence — The direct two-seed probes show value landing, but the committed season lane is a priced proxy rather than a florist bunch sale. |
| Findings | [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked, source-verified and runtime-probed. |

## Top findings

- F-01 (Medium): channel premium readout is not the settled (standing-scaled) premium.
- F-02 (Medium): committed florist evidence is a priced proxy.
- F-03 (Info): prompt premise of a missing florist channel is stale.
- F-04 (Low): no florist sales slice at orientation.
