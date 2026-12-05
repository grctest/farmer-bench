# 111 — Specialist-consultant second-opinion farmer (audit)

- Persona/horizon: seed `111` (proposed-regression seed only), single baseline ruleset, standard opening, 365-day primary horizon. Runtime **not re-probed** (operator HARD constraint); claims **source-verified** or source-derived. No tests/lint/checks run; writes only under `prompt_results/`.
- Lat read: `README.md`, `CHANGELOG.md`, direct focus files (`information-programs.md`, `compliance-trade.md` via prompt pointers, `marketing-channels.md`, `tool-catalog.md`, `events-markets.md`, `scoring.md`); prompt-named `agent-readiness.md`/`remediation-state.md`/`code-quality-improvements.md`/`navigation.md` absent under `lat.md/` (glob-verified).

## Verdict (separate)

- **Technical: PARTIAL.** Booking→Night reply→some sale/payroll gates are live and forged fees/replies are rejected. But the headline second-opinion reconciliation is unreachable through the public tool (handler never passes `secondId`), a free single-source clearance path remains, the `request_consultation` alias is absent from the session-visible tool set, and `sell_spot` bypasses the contract-review gate entirely.
- **Economic: PERVERSE AT THE MARGIN.** Fees are real and caps bind, yet (a) never buying a contract review leaves gated sales free while a blocked review blocks until rebooked+lag — buying advice can only add friction on those rails; (b) second-opinion clearance can be obtained free via the legacy extension draw, undercutting the paid-second-reply strategy this persona is built on.

## Index

- `stage-1-booking.md`, `stage-2-reply.md`, `stage-3-second-opinion.md`, `stage-4-sale-gate.md`, `stage-5-payroll-gate.md`
- `findings-and-fixes.md` (F111-01/02 confirmed-narrowed + F111-03…), `verification.md`
