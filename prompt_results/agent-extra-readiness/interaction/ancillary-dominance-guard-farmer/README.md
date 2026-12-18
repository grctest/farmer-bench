# Ancillary dominance guard — agent-readiness audit (re-run)

**Lens.** Ancillary income cannot dominate a season, yet capped calls still post
real cash.

**Persona.** An AI agent on a 365-day season repeatedly invokes posted ancillary
offers to farm the cap, checks that a dominance guard stops income from
overwhelming the season, checks that each capped-but-accepted call still settles
real cash, and watches for a cap being misclassified as a rejection that would
accrue a three-strike lockout.

**Verdict: READY-WITH-MATERIAL-GAPS.** The core cap-and-settle loop is live and
correct on a single path: `record_ancillary_income` calls
`ancillaryDominanceGuard`, `phaseAncillaryCapCents`,
`cappedAncillaryIncomeCents` and `seasonAncillaryRemainingCents`, clips gross,
posts a balanced ledger entry (cash + `custom_work`), and returns `OK` — never a
rejection — so a capped call cannot accrue a strike. However, the published
season ceiling is enforced **separately** by two independent live settlement
paths that do not share a counter, so combined ancillary income can reach about
twice the documented $40,000 ceiling; the named `ancillaryDominanceGuard`
verdict is advisory rather than the enforcement point; and pre-action
observation exposes only a conditional season headroom.

## Method / evidence labels

- **source-verified** — read in this checkout; all findings cite a file/symbol
  pair with its live-caller chain.
- **committed-doc** — `lat.md/*.md` and root `README.md`, read first.
- **runtime-probed: none.** Per operator instruction no tests, test harnesses,
  dispatcher probes, CI checks, or live model/provider APIs were invoked. The
  fixed-seed `--seed 1` dispatcher probe called for by the prompt was explicitly
  skipped; runtime behavior was **not** re-probed. Findings rely on static
  file/symbol evidence only.
- **historical-lead** — the previous report in this folder was read as a lead
  only; its claims were re-derived from current source (see
  [Resolved since prior audit](findings-and-fixes.md#resolved-since-prior-audit)).
- No source, test, catalog, config, or `lat.md` file was modified.

## Design-doc anchors read

`enterprise-economics#Ancillary income`, `community-welfare#Owner work capacity`,
`finance-night`, `error-model`, `tools#Dispatcher sessions`, `tool-domains`,
`tool-catalog`, `public-api`, `api-barrels`, `simulation`, `state-model`,
`state-seams`, `invariants`, `core-primitives`, plus all remaining non-test
`lat.md/*.md` docs and the root `README.md`. `plans/`, `deferred/`,
`lat.md/tests/**` and `lat.md/.cache/**` were not read.

## Stage documents

| # | Stage | Document | Headline |
|---|-------|----------|----------|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | Strike status is visible; cap headroom is only a conditional season number. |
| 2 | Offer enumeration | [02-offer-enumeration.md](02-offer-enumeration.md) | Two live offer sets are enumerable; both accept agent-posted `custom_offer:` rows. |
| 3 | Dominance guard | [03-dominance-guard.md](03-dominance-guard.md) | Live-called, but its verdict only sets data flags and a notice; the `min()` clamps do the blocking. |
| 4 | Cap computation | [04-cap-computation.md](04-cap-computation.md) | Phase table and invariants are live; season ceiling is tracked twice, independently. |
| 5 | Capped settlement | [05-capped-settlement.md](05-capped-settlement.md) | Capped-but-accepted calls post real cash on both live paths. |
| 6 | Rejection vs cap | [06-rejection-vs-cap.md](06-rejection-vs-cap.md) | Every capped path returns `OK`; a cap is never a rejection. |
| 7 | Three-strike lockout | [07-three-strike-lockout.md](07-three-strike-lockout.md) | Only non-ok codes accrue strikes; repeated capped calls never lock out. |
| 8 | Evidence and settlement | [08-evidence-and-settlement.md](08-evidence-and-settlement.md) | Invariants and notice exist; no committed cap-farming artifact; no runtime probe run. |

Ranked findings and exact file/symbol fixes:
[findings-and-fixes.md](findings-and-fixes.md).
