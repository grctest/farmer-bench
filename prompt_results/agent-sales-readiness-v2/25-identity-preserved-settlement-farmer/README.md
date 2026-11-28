# Audit pack — 25-identity-preserved-settlement-farmer

Re-run of the 25 sales/valuation audit prompt against the **current** `src/` and non-test `lat.md` tree. This pack fully replaces the prior stale content.

## Lens

Conforming IP lots earn a capped premium, failed lots a discount, and identity gates must fail closed.

Design docs consulted for intent: `lat.md/compliance-trade.md`, `lat.md/marketing-channels.md`, `lat.md/catalog-domains.md`, plus root `README.md`. Excluded: `plans/`, `deferred/`, `lat.md/tests/**`, `lat.md/.cache/**`.

## Verdict

**MOSTLY WORKS** — All four gates are consumed and fail closed with a capped premium and failed-lot discount. Evidence lanes are still proxies, and per-gate pass/fail is not surfaced in observation.

## Evidence legend (re-run labels)

- **source-verified** — symbol opened in current `src/` during this re-run; live-caller chain traced with `grep` across `src/`.
- **committed-artifact** — value read from the committed `docs/reference/scripted-year-baseline.json` (not re-executed here).
- **runtime-probed** — executed CLI/helper run. **None re-executed in this re-run:** `bun` is not installed in this environment. Prior-run probe numbers are retained only where the committed artifact independently corroborates them; no fresh runtime claim is made.

No live model provider was used. Only non-test `lat.md` docs and `README.md` were read for design intent; `plans/`, `deferred/`, `lat.md/tests/**` and `lat.md/.cache/**` were excluded. Scope guardrails (home life, succession, out-of-lens domains) were respected.

## Findings summary

| ID | Severity | Status | Finding | Stage |
|---|---|---|---|---|
| F-01 | High | OPEN | Committed `specialty_ip_malting_sale` scenario does not exercise specialty settlement | 7,8 |
| F-02 | Medium | OPEN | Lens counterfactual is a synthetic corn IP premium | 8 |
| F-03 | Low | OPEN | Per-gate pass/fail not surfaced in `buildObservation` | 1 |
| F-04 | Info (works) | WORKS | All named gate helpers, cap and discount verified | 3,4,5,6 |

Full severity-ranked detail, exact file/symbol fixes and removed/resolved items: [findings-and-fixes.md](findings-and-fixes.md).

## Stage index

- [Orientation](stage-01-orientation.md)
- [Contract and tools](stage-02-contract-and-tools.md)
- [Identity gates](stage-03-identity-gates.md)
- [Premium](stage-04-premium.md)
- [Failed lot](stage-05-failed-lot.md)
- [Gate independence](stage-06-gate-independence.md)
- [Settlement path](stage-07-settlement-path.md)
- [Settlement and evidence](stage-08-settlement-and-evidence.md)

## Re-run scope notes

- Persona out of scope: farm home life, post-death succession, and all domains outside the stated lens.
- No source, test, config, `lat.md`, prompt, golden or reference artifact was modified by this audit; only this pack's documents were rewritten.
