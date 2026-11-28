# Audit pack — 22-stone-bruise-rock-ingestion-farmer

Re-run of the 22 sales/valuation audit prompt against the **current** `src/` and non-test `lat.md` tree. This pack fully replaces the prior stale content.

## Lens

Stone load docks root-crop value and rock without a trap bills repair and downtime.

Design docs consulted for intent: `lat.md/enterprise-economics.md`, `lat.md/crops.md`, `lat.md/machinery-labor.md`, plus root `README.md`. Excluded: `plans/`, `deferred/`, `lat.md/tests/**`, `lat.md/.cache/**`.

## Verdict

**PARTIAL** — Both helpers are genuinely wired into harvest and hit cash/downtime, but the trap lever still has no public writer, the realized dockage is not echoed on the lot/receipt (only a forward risk is published), and the lens counterfactual remains a herd-health proxy.

## Evidence legend (re-run labels)

- **source-verified** — symbol opened in current `src/` during this re-run; live-caller chain traced with `grep` across `src/`.
- **committed-artifact** — value read from the committed `docs/reference/scripted-year-baseline.json` (not re-executed here).
- **runtime-probed** — executed CLI/helper run. **None re-executed in this re-run:** `bun` is not installed in this environment. Prior-run probe numbers are retained only where the committed artifact independently corroborates them; no fresh runtime claim is made.

No live model provider was used. Only non-test `lat.md` docs and `README.md` were read for design intent; `plans/`, `deferred/`, `lat.md/tests/**` and `lat.md/.cache/**` were excluded. Scope guardrails (home life, succession, out-of-lens domains) were respected.

## Findings summary

| ID | Severity | Status | Finding | Stage |
|---|---|---|---|---|
| F-01 | High | OPEN | Rock-trap mitigation is an unwritable state seam | 1,7 |
| F-02 | Medium | OPEN (forward risk now published) | Realized bruise dockage is cash-real but not observable as a sale dockage | 1,3,8 |
| F-03 | Medium | OPEN | Published counterfactual uses a herd-health proxy | 8 |
| F-04 | Info (works) | WORKS | Suspected dead stone/rock wiring is stale | 4,5,6 |
| F-05 | Info (works) | WORKS | Seeded stone damage is real | 4 |

Full severity-ranked detail, exact file/symbol fixes and removed/resolved items: [findings-and-fixes.md](findings-and-fixes.md).

## Stage index

- [Orientation](stage-01-orientation.md)
- [Stone scoring](stage-02-stone-scoring.md)
- [Dockage at sale](stage-03-dockage-at-sale.md)
- [Rock ingestion](stage-04-rock-ingestion.md)
- [Downtime](stage-05-downtime.md)
- [Wiring](stage-06-wiring.md)
- [Mitigation payoff](stage-07-mitigation-payoff.md)
- [Settlement and evidence](stage-08-settlement-and-evidence.md)

## Re-run scope notes

- Persona out of scope: farm home life, post-death succession, and all domains outside the stated lens.
- No source, test, config, `lat.md`, prompt, golden or reference artifact was modified by this audit; only this pack's documents were rewritten.
