# The biogas-revenue farmer — agentic-readiness re-audit (sales lens)

**Verdict: mechanics live and runtime-probed; feedstock and evidence are the gaps.** Herd/power gates, capital debit, once-year cash and soil-nutrient digestate application are real; the advisory-seam suspicion is stale. Gaps: no manure mass debited as feedstock, a proxy-only lens counterfactual, and a mislabeled observation field.

## Scope and method
Read root `README.md` and all non-test `lat.md/` docs (no `plans/`, `deferred/`, `lat.md/tests/**`, `lat.md/.cache/**`), then traced every section-3 stage and every named section-4 symbol to its definition and all callers in current `src/farmbench/`. Every gap was re-verified; findings that the current source no longer supports are marked resolved. The prior "no probe" limitation is closed on this re-run.

## Evidence standard (re-run, current source)

Every claim below carries one of three labels:

- **source-verified** — exact `src/farmbench/...` symbol plus its live-caller chain in current `src/` (checked on this re-run, not inherited from the prior sweep).
- **runtime-probed** — a fixed-seed (`--seed 1`) dispatcher or scripted-year probe run on this re-run. The probe harness is `node --import /tmp/opencode/register.mjs /tmp/opencode/<probe>.ts`; the loader shims `bun:sqlite` to Node's built-in SQLite and supplies the `Bun` globals used by catalog loading. No workspace source, config, test or golden artifact was modified by the harness, and no live model provider was invoked.
- **committed-artifact** — `docs/reference/scripted-year-baseline.json` read as committed evidence only; the corresponding scenario was also **runtime-probed** again this re-run where noted.

Prior-sweep findings that the current source no longer supports are marked **NOW-FIXED** in `findings-and-fixes.md` and removed from the active severity list. Stale prompt premises are recorded as Info, never as defects.

## Probe commands used on this re-run

- `node --import /tmp/opencode/register.mjs /tmp/opencode/b059-lens55c.ts`
- `node --import /tmp/opencode/register.mjs /tmp/opencode/b059-lens55d.ts`
- `node --import /tmp/opencode/register.mjs /tmp/opencode/b059-year.ts`

## Document index

| Stage | Document | One-line status |
|---|---|---|
| [stage-1-orientation.md](stage-1-orientation.md) | Stage 1 — Orientation — Herd size, power state and digester status are observable; the annual-revenue readout reports a NAV delta instead of the published 1,000,000c contract. |
| [stage-2-build-gate.md](stage-2-build-gate.md) | Stage 2 — Build gate — Herd size and `powerAvailable` genuinely block construction in live state. |
| [stage-3-feedstock.md](stage-3-feedstock.md) | Stage 3 — Feedstock — Digestate is minted from herd head count; no stored manure mass is debited as feedstock. |
| [stage-4-revenue.md](stage-4-revenue.md) | Stage 4 — Revenue — Annual flat revenue is posted once per digester-year to cash/other_income; it is cash, not a notice. |
| [stage-5-resale-share.md](stage-5-resale-share.md) | Stage 5 — Resale share — `DIVERSIFIED_RESALE_SHARE` is applied in a real disposal sale, not just a valuation label. |
| [stage-6-digestate.md](stage-6-digestate.md) | Stage 6 — Digestate — Applying digestate debits the lot and changes field soil nutrients and residue — a real state effect. |
| [stage-7-tools-and-price.md](stage-7-tools-and-price.md) | Stage 7 — Tools and price — Build, settle and apply tools are exposed and reachable; there is no caller-price argument on any of them. |
| [stage-8-settlement-and-evidence.md](stage-8-settlement-and-evidence.md) | Stage 8 — Settlement and evidence — The 365-day lane posts biogas cash, but its lens counterfactual is a proxy shared with the ecosystem-credit lens. |
| Findings | [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked, source-verified and runtime-probed. |

## Top findings

- F-01 (Medium): no manure feedstock debit into the digester.
- F-02 (Medium): lens counterfactual is a proxy shared with lens 56.
- F-03 (Low): observation reports a NAV delta as annual revenue.
- F-04 (Low): digestate coproduct credit is a valuation, not a sale.
