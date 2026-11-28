# Audit pack — 28-nav-forced-liquidation-farmer

Re-run of the 28 sales/valuation audit prompt against the **current** `src/` and non-test `lat.md` tree. This pack fully replaces the prior stale content.

## Lens

Book value buckets and bankruptcy haircuts must agree with what sales actually realize.

Design docs consulted for intent: `lat.md/scoring.md`, `lat.md/enterprise-economics.md`, `lat.md/marketing-channels.md`, plus root `README.md`. Excluded: `plans/`, `deferred/`, `lat.md/tests/**`, `lat.md/.cache/**`.

## Verdict

**MOSTLY WORKS** — Both NAV bases share one bucket fold and haircut table and the committed seed-1 figures agree with the prior probe; haircuts remain scoring math rather than realized liquidation quotes, and the counterfactual is a machine-resale proxy.

## Evidence legend (re-run labels)

- **source-verified** — symbol opened in current `src/` during this re-run; live-caller chain traced with `grep` across `src/`.
- **committed-artifact** — value read from the committed `docs/reference/scripted-year-baseline.json` (not re-executed here).
- **runtime-probed** — executed CLI/helper run. **None re-executed in this re-run:** `bun` is not installed in this environment. Prior-run probe numbers are retained only where the committed artifact independently corroborates them; no fresh runtime claim is made.

No live model provider was used. Only non-test `lat.md` docs and `README.md` were read for design intent; `plans/`, `deferred/`, `lat.md/tests/**` and `lat.md/.cache/**` were excluded. Scope guardrails (home life, succession, out-of-lens domains) were respected.

## Findings summary

| ID | Severity | Status | Finding | Stage |
|---|---|---|---|---|
| F-01 | Medium | OPEN | Forced-liquidation haircuts are scoring math, not realized sale quotes | 5,8 |
| F-02 | Medium | OPEN | Lens counterfactual is a machine-resale proxy | 8 |
| F-03 | Low | OPEN | `collectRawSums` is module-private | 2 |
| F-04 | Low | OPEN (prior-run claim, not re-probed) | Seed-1 year has zero growing/perennial/ecosystem buckets | 1,3,4 |
| F-05 | Info (works) | WORKS | Single-fold NAV and rankability verified | 1,6,7,8 |

Full severity-ranked detail, exact file/symbol fixes and removed/resolved items: [findings-and-fixes.md](findings-and-fixes.md).

## Stage index

- [Orientation](stage-01-orientation.md)
- [Raw buckets](stage-02-raw-buckets.md)
- [Growing and perennial value](stage-03-growing-and-perennial.md)
- [Ecosystem value](stage-04-ecosystem-value.md)
- [Forced liquidation](stage-05-forced-liquidation.md)
- [NAV agreement](stage-06-nav-agreement.md)
- [Outcome](stage-07-outcome.md)
- [Settlement and evidence](stage-08-settlement-and-evidence.md)

## Re-run scope notes

- Persona out of scope: farm home life, post-death succession, and all domains outside the stated lens.
- No source, test, config, `lat.md`, prompt, golden or reference artifact was modified by this audit; only this pack's documents were rewritten.
