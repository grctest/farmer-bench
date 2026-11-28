# Audit pack — 23-certification-premium-farmer

Re-run of the 23 sales/valuation audit prompt against the **current** `src/` and non-test `lat.md` tree. This pack fully replaces the prior stale content.

## Lens

Active certification multiplies sale price while a failed audit must remove it.

Design docs consulted for intent: `lat.md/compliance-trade.md`, `lat.md/marketing-channels.md`, `lat.md/community-welfare.md`, plus root `README.md`. Excluded: `plans/`, `deferred/`, `lat.md/tests/**`, `lat.md/.cache/**`.

## Verdict

**MOSTLY WORKS** — Application, status, premium and audit revocation are live across crop, livestock and specialty outlets; audit outcome/suspension is now observable. Remaining weaknesses are the proxy lens counterfactual, a seeded-only audit draw, and the crop-id pairing for animal products.

## Evidence legend (re-run labels)

- **source-verified** — symbol opened in current `src/` during this re-run; live-caller chain traced with `grep` across `src/`.
- **committed-artifact** — value read from the committed `docs/reference/scripted-year-baseline.json` (not re-executed here).
- **runtime-probed** — executed CLI/helper run. **None re-executed in this re-run:** `bun` is not installed in this environment. Prior-run probe numbers are retained only where the committed artifact independently corroborates them; no fresh runtime claim is made.

No live model provider was used. Only non-test `lat.md` docs and `README.md` were read for design intent; `plans/`, `deferred/`, `lat.md/tests/**` and `lat.md/.cache/**` were excluded. Scope guardrails (home life, succession, out-of-lens domains) were respected.

## Findings summary

| ID | Severity | Status | Finding | Stage |
|---|---|---|---|---|
| F-01 | Medium | OPEN | Lens counterfactual is a synthetic corn premium | 8 |
| F-02 | Medium | PARTIALLY FIXED | Failed-audit path is seeded but only partly requestable/observable | 6 |
| F-03 | Low | OPEN | Livestock certification prices on `cropId: productId` | 3,5 |
| F-04 | Info (works) | WORKS | Application, premium, revocation and multi-outlet settlement verified | 2,3,4,5,7 |

Full severity-ranked detail, exact file/symbol fixes and removed/resolved items: [findings-and-fixes.md](findings-and-fixes.md).

## Stage index

- [Orientation](stage-01-orientation.md)
- [Application](stage-02-application.md)
- [Transition definition](stage-03-transition-definition.md)
- [Premium helper](stage-04-premium-helper.md)
- [Sale resolution](stage-05-sale-resolution.md)
- [Audit failure](stage-06-audit-failure.md)
- [Channel access](stage-07-channel-access.md)
- [Settlement and evidence](stage-08-settlement-and-evidence.md)

## Re-run scope notes

- Persona out of scope: farm home life, post-death succession, and all domains outside the stated lens.
- No source, test, config, `lat.md`, prompt, golden or reference artifact was modified by this audit; only this pack's documents were rewritten.
