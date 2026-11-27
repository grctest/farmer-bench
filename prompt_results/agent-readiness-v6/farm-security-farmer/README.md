# Farm-security farmer — agent readiness v6

## Overall verdict

**Partially functional.** The five security tools are live, deterrence genuinely scales the posted theft loss, and alarms/investigations settle real cash; site-targeted protection, status detail and economic payoff remain incomplete or unverified.

- **Technical support:** Partially functional. All five tools, site validation, unique ids, paid patrol/investigation, camera/control deterrence and theft settlement are wired. Deterrence is farm-wide despite site arguments, and status/observation omit coverage and wear detail.
- **Economic viability:** Not verifiable. No protected-versus-unprotected fixed-seed comparison was run; theft loss bands are far below control costs.

## Scope

Loss-prevention strategy: install lights/alarms/locks/GPS, patrol on schedule, answer alarms with paid investigations, and scale theft loss through a single deterrence factor. Out of scope: production depth, insurance claims, community relations beyond alarms, home life and succession.

## Method and evidence

Source-only trace of prompt 79 through non-test `lat.md/` docs (`land-water.md`, `machinery-labor.md`, `scheduler.md`, `enterprise-economics.md`, `finance.md`, `finance-night.md`, `scoring.md`, `events-markets.md`, `tool-catalog.md`, `tool-plumbing.md`, `agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`), root `README.md`/`CHANGELOG.md`, then current `src/`. Prior v4 material was read after source analysis as a lead only. No tests, check chain, CLI, scripts, probes or providers were run. Evidence labels: **source-verified** plus **historical** lead only.

## Severity counts

Critical 0 · High 0 · Medium 4 · Low 1.

## Stage documents

| # | Stage | Verdict | Document |
|---|---|---|---|
| 1 | Orientation | Partially functional | [stage-1-orientation.md](stage-1-orientation.md) |
| 2 | Installation | Functional | [stage-2-installation.md](stage-2-installation.md) |
| 3 | Patrols | Partially functional | [stage-3-patrols.md](stage-3-patrols.md) |
| 4 | Alarms | Functional | [stage-4-alarms.md](stage-4-alarms.md) |
| 5 | Deterrence math | Partially functional | [stage-5-deterrence-math.md](stage-5-deterrence-math.md) |
| 6 | Losses | Functional | [stage-6-losses.md](stage-6-losses.md) |
| 7 | Profit and repeatability | Not verifiable | [stage-7-profit-and-repeatability.md](stage-7-profit-and-repeatability.md) |

## Top open issues

- FS-79-1 (Medium): `theftDeterrenceFactor(state)` has no site parameter; patrols/controls protect the whole farm regardless of `siteId`.
- FS-79-2 (Medium): `get_security_status` omits control coverage/power/persistence and patrol days remaining; observation publishes only alarm alerts.
- FS-79-3 (Medium): a worn-out security camera voids deterrence; `get_automation_status` has a service hint but observation has no high-severity deterrence-loss alert.
- FS-79-4 (Medium): theft bands (2,500/10,000/25,000 c) cannot be shown to repay control+camera+patrol costs.
- FS-79-5 (Low): installed control `conditionPct` is stamped 100 and never decays; only `persistenceDays` expires coverage.

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
