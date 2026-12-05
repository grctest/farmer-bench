# FarmBench audit — the farm-security farmer (prompt 79)

Overall verdict: **Partially functional** (source-only audit; runtime NOT re-probed)
Technical support: Partial — install/patrol/alarm tools, alerts, theftNight and ledger are wired, but the patrol benefit never reaches theftNight and controls are site-blind.
Economic viability: **Not viable in a 365-day season on source arithmetic** — one theft night/year costs at most 25,000c undeterred; the cheapest control costs 45,000c and weekly patrols cost 62,400c/yr (see `findings-and-fixes.md` E1).

Evidence class for every material claim below: **source-verified** unless labelled otherwise. No tests/lint/typecheck/providers/scripts were run (per operator HARD constraint); no dispatcher probe was authorized, so no runtime success is claimed. Seed/ruleset/opening/horizon: not applicable to a source-only audit; horizon under audit is the prompt's 365-day season on the single ruleset (`README.md:13`).

## Index
- Stages 1–7: `01-orientation.md`, `02-installation.md`, `03-patrols.md`, `04-alarms.md`, `05-deterrence-math.md`, `06-losses.md`, `07-profit-and-repeatability.md`
- `findings-and-fixes.md` — ranked findings, exact fixes, proposed +/- regressions
- `verification.md` — what was grep/source-verified, what was not probed

## Top findings (details in findings-and-fixes.md)
1. **High F-SEC-1 (prompt F1, updated mechanism):** `theftNight` calls `theftDeterrenceFactor(next)` with no siteId (`finance/transfers-night.ts:179`), and with no siteId the patrol term is `false` (`farm-security.ts:498-500`) — patrols paid for never reduce the theft loss. Conversely every installed control and any camera apply farm-wide regardless of site (`farm-security.ts:473-492`), so a lock at site A protects site B. The prompt's "patrol at A protects B" is inverted for patrols in current source; the site-blindness defect is still open.
2. **High F-SEC-2 (economic):** maximum avoidable loss in 365 days is ≤23,750c (one high-severity theft, 25,000c, factor floor 0.05) — less than the cheapest control (lock 45,000c, `farm-security.ts:37-43`). Deterrence cannot pay for itself within the horizon.
3. **Resolved in current source (do not re-report as open):** prompt F4 alarm cap — `raiseSecurityAlarm` prunes investigated alarms above `MAX_SECURITY_ALARMS` and sequences ids via `nextSequenceAfter('ALARM', …)` (`farm-security.ts:323-344`). Prompt F3 "cash-capped with no receivable" — current `theftNight` books the uncovered remainder as a payable via `postUncoveredObligation` (`transfers-night.ts:209-218`, `obligations-night.ts:288-328`); the prompt still-open note is stale against source.
4. **Medium:** control `conditionPct` is written 100 and never decayed by any caller; security tools have no hand-written schema/`REQUIRED_TOOL_ARGS` (generated fallback only).
