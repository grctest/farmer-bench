# The net-metering farmer — agentic-readiness re-audit (sales lens)

**Verdict: mechanics live and runtime-probed; tariff provenance and season evidence are the gaps.** A live export path (`sell_power_export` / alias `settle_power_export` -> `settlePowerExport`) posts cash at a state-derived 8c/kWh tariff; electricity is buy-only and outage/fuel costs are real. The prompt premise that no export path exists is stale.

## Scope and method
Read root `README.md` and all non-test `lat.md/` docs (no `plans/`, `deferred/`, `lat.md/tests/**`, `lat.md/.cache/**`), then traced every section-3 stage and every named section-4 symbol to its definition and all callers in current `src/farmbench/`. Every gap was re-verified; findings that the current source no longer supports are marked resolved. The prior "no probe" limitation is closed on this re-run; all deltas below are observed.

## Evidence standard (re-run, current source)

Every claim below carries one of three labels:

- **source-verified** — exact `src/farmbench/...` symbol plus its live-caller chain in current `src/` (checked on this re-run, not inherited from the prior sweep).
- **runtime-probed** — a fixed-seed (`--seed 1`) dispatcher or scripted-year probe run on this re-run. The probe harness is `node --import /tmp/opencode/register.mjs /tmp/opencode/<probe>.ts`; the loader shims `bun:sqlite` to Node's built-in SQLite and supplies the `Bun` globals used by catalog loading. No workspace source, config, test or golden artifact was modified by the harness, and no live model provider was invoked.
- **committed-artifact** — `docs/reference/scripted-year-baseline.json` read as committed evidence only; the corresponding scenario was also **runtime-probed** again this re-run where noted.

Prior-sweep findings that the current source no longer supports are marked **NOW-FIXED** in `findings-and-fixes.md` and removed from the active severity list. Stale prompt premises are recorded as Info, never as defects.

## Probe commands used on this re-run

- `node --import /tmp/opencode/register.mjs /tmp/opencode/b059-lens54.ts`
- `node --import /tmp/opencode/register.mjs /tmp/opencode/b059-lens54b.ts`
- `node --import /tmp/opencode/register.mjs /tmp/opencode/b059-year.ts`

## Document index

| Stage | Document | One-line status |
|---|---|---|
| [stage-1-orientation.md](stage-1-orientation.md) | Stage 1 — Orientation — Power availability, outage flag and an export quote are observable before any decision; the export quote uses an 8c/kWh engine tariff. |
| [stage-2-power-availability.md](stage-2-power-availability.md) | Stage 2 — Power availability — `powerAvailable` gates real automation/herd work and export settlement, not merely a status notice. |
| [stage-3-outage-handling.md](stage-3-outage-handling.md) | Stage 3 — Outage handling — Reporting an outage persists a real gate with economic consequences; nightly generator fuel burn is a separate cost path. |
| [stage-4-purchased-input.md](stage-4-purchased-input.md) | Stage 4 — Purchased input — Electricity is catalogued buy-only at 12c/kWh with no sale/credit counterpart row. |
| [stage-5-energy-cost.md](stage-5-energy-cost.md) | Stage 5 — Energy cost — Pumping energy is debited as a real utilities/cash cost through the water-rights path. |
| [stage-6-export-path.md](stage-6-export-path.md) | Stage 6 — Export path — Two live export tools settle metered kWh to cash; the prompt premise that no export tool exists is stale. |
| [stage-7-caller-price.md](stage-7-caller-price.md) | Stage 7 — Caller price — Caller price, tariff and kWh arguments are explicitly reported as ignored; the engine tariff is authoritative but hard-coded. |
| [stage-8-settlement-and-evidence.md](stage-8-settlement-and-evidence.md) | Stage 8 — Settlement and evidence — Direct dispatcher value flow is real, but the committed 365-day season lane never exercises a standalone net-metering sale. |
| Findings | [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked, source-verified and runtime-probed. |

## Top findings

- F-01 (Medium): hard-coded 8c tariff bypasses the 12c catalog row.
- F-02 (Medium): `creditStandalonePowerSurplus` has no posting caller.
- F-03 (Medium): the 365-day lane never calls an export tool.
- F-04 (Info): prompt premise of no export path is stale.
