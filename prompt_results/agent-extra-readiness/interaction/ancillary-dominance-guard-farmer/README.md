# Ancillary-dominance guard — readiness audit index

Scope: **ancillary income cannot dominate a season, yet capped calls still post real cash**, through public tools in a fixed-seed `--seed 1` season.

## Evidence convention (re-audit 2026-11-28)

- **[source-verified]** — direct read of current `src/`, live-caller chain named.
- **[runtime-probed]** — Node 26 `--experimental-strip-types` helper probe at seed 1; commands + outputs in stage docs.
- **[committed-artifact]** — not needed; no recent commit closed a finding in this folder.
- No full 365-day dispatcher run (`bun` unavailable); no call-by-call transcript claimed.

## Stage documents

1. [Orientation](01-orientation.md) — cap headroom, dominance headroom and strike visibility.
2. [Offer enumeration](02-offer-enumeration.md) — repeated ancillary calls via public tools.
3. [Dominance guard](03-dominance-guard.md) — `ancillaryDominanceGuard` live boundary.
4. [Cap computation](04-cap-computation.md) — `phaseAncillaryCapCents` consistency.
5. [Capped settlement](05-capped-settlement.md) — `cappedAncillaryIncomeCents` → real cash.
6. [Rejection vs cap](06-rejection-vs-cap.md) — cap is not a strike.
7. [Three-strike lockout](07-three-strike-lockout.md) — repeated capped calls and strikes.
8. [Evidence and settlement](08-evidence-and-settlement.md) — final verdict.
9. [Findings and fixes](findings-and-fixes.md) — severity-ranked.

## Verdict

**Core cash and cap mechanics work.** The dominance guard and phase/season caps are applied on the live tool path; a capped-but-accepted call posts real cash and is not classified as a rejection, so it does not accumulate strikes. Three observability/design gaps remain: `customHire.capCents` actually reports booked income and no headroom or strike view exists, a fully exhausted call returns `OK` with zero cash, and the documented `night` cap is unreachable because the tool remaps night to evening.

## Design grounding

Read all non-test `lat.md/*.md` plus root `README.md`; anchors `lat.md/enterprise-economics.md#Ancillary income`, `lat.md/community-welfare.md#Owner work capacity`, `lat.md/finance-night.md`, `lat.md/error-model.md`.
