# Water-right acquisition (`WR-<fieldId>` / `WELL-<fieldId>`) — agentic-readiness audit

## Verdicts

| Dimension | Verdict |
|---|---|
| **Overall** | **Partially functional** |
| Technical support | **Partially functional** — the priced right, gates, energy, hazards, tile grid and their Night/settlement callers are wired to live state; remaining gaps are a discounted-entitlement exploit, an inert setback gate, a silent expired-right no-op and stale advisory/helper prose |
| Economic viability | **Not verifiable** — no fixed-seed public-dispatcher probe was authorized; the published whole-farm scripted-year result is a `committed-artifact`, not a per-entity margin. |

Method: read-only, source-first. Focused direct reads of non-test `lat.md/*.md` (excluding `lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and `CHANGELOG.md`, established intent; findings were then formed from current `src/` and catalog data before any prior audit pack was consulted. No `bun test`, full check chain, dispatcher probe or live model provider was run.

## Entity under audit

one priced, dated right: acquisition formula, expiry, acreage/volume/capacity/burst/soil gates and non-destructive rejection.

one right is priced from the catalog, persisted with an expiry, gated at booking and settlement, and refused non-destructively on every guard path.

## Persona (recorded, not executed)

- **Seed:** 3 (the only profitable published `committed-artifact` seed); **not re-probed**.
- **Ruleset:** `standard` (root `README.md`). **Opening scenario:** canonical standard farm.
- **Horizon:** 365 days across the four phase clocks (`engine/tick.ts#CANONICAL_SYSTEM_ORDER`, `engine/clock.ts`).
- **Posture:** source-first, read-only. No `bun test`, no full `bun run check` chain, no public-dispatcher probe, no live model provider. Runtime behavior is explicitly **not re-probed**.

## Evidence labels

| Label | Meaning |
|---|---|
| `source-verified` | Direct read of current `src/` or catalog data on 2026-11-28 with exact file/symbol; caller sweeps used to confirm liveness. |
| `committed-artifact` | Dated prose/JSON in `lat.md/`, root `README.md` or `CHANGELOG.md`; intent/evidence of a past change, not proof of today's runtime. |
| `runtime-probed` | Fixed-seed public-dispatcher execution. **None in this audit** — no operator authorization was given. |
| `historical` | Prior-report claim retained only for finding-ID traceability; never used to establish current status. |

Source-derived arithmetic is used to prove mechanics and impossibilities only; it
never asserts that a 365-day dispatcher run succeeded.

## Severity counts

| Critical | High | Medium | Low | Verdict-level |
|---:|---:|---:|---:|---:|
| 0 | 1 | 3 | 4 | 1 |

## Top issues

| ID | Sev | One-line finding |
|---|---|---|
| WF-01 | High | caller can understate acres and buy a full-field right at a discounted price |
| WF-02 | Medium | setback gate has no producer for its three distance inputs |
| WF-03 | Medium | missing/expired right at completion silently no-ops |

## Stage documents

| Stage | Focus | Gate bottom line |
|---|---|---|
| [stage-01-identity-catalog.md](stage-01-identity-catalog.md) | Identity and acquisition | PASS with an acres-pricing partial |
| [stage-02-right-acquisition-cost.md](stage-02-right-acquisition-cost.md) | Right acquisition and cost | PASS except for a caller-controlled acres exploit |
| [stage-03-feasibility-gates.md](stage-03-feasibility-gates.md) | Feasibility gates | PASS with one inert sub-gate |
| [stage-04-source-selection-drought.md](stage-04-source-selection-drought.md) | Source selection under drought | PASS with an observation gap |
| [stage-05-volume-energy-stage-weights.md](stage-05-volume-energy-stage-weights.md) | Volume, energy and stage weights | PASS with economic caveat |
| [stage-06-yield-effect-uniformity.md](stage-06-yield-effect-uniformity.md) | Yield effect and uniformity | PASS with advisory duplicates |
| [stage-07-frost-winterisation-burst.md](stage-07-frost-winterisation-burst.md) | Frost, winterisation and burst pipe | PASS; no remaining core hazard defect |
| [stage-08-setbacks-environmental.md](stage-08-setbacks-environmental.md) | Setbacks and environmental gates | FAIL on the applicable data-producer gate |
| [stage-09-drainage-interaction.md](stage-09-drainage-interaction.md) | Drainage interaction | PASS with a status/settlement slope divergence |
| [stage-10-observation-alerts.md](stage-10-observation-alerts.md) | Observation and alerts | PASS with two observation gaps |
| [stage-11-ledger-nav-settlement.md](stage-11-ledger-nav-settlement.md) | Ledger, NAV and settlement | PASS with one silent no-op |
| [stage-12-profit-invariants-repeatability.md](stage-12-profit-invariants-repeatability.md) | Profit, invariants and repeatability | NOT VERIFIABLE (technical support partly proven) |

## Supporting documents

- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings with exact file/symbol fixes, positive/negative regressions and a now-fixed list.
- [verification.md](verification.md) — documents read, trace chain, caller sweeps, evidence classes and what was not probed.

Pack: `entity-readiness/water/water-right-acquisition`. Re-audited 2026-11-28.
