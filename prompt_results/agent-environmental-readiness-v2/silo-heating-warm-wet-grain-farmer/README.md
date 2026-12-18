# Silo heating warm wet grain — agent-readiness audit

**Lens:** warm wet grain self-heats in bins, with a lower threshold for oilseed and a
nightly bushel loss rather than a notice-only result. Bin-dust-fire/smoke damage is out
of scope; this is the heating-loss path itself.

**Persona:** an AI agent playing one fixed-seed 365-day season (4 phases/day, 1,460 ticks)
through the public tool surface, restricted to grain and oilseed lots held in bins.
Guided by `--seed 1`-style determinism, but **no live model provider and no fixed-seed
dispatcher probe were run** — the operator forbids tests and live-provider calls. All
findings are derived from current source (`src/`) and committed artifacts/docs.

**Verdict: READY-WITH-GAPS.** The heating predicate, the oilseed gate, the real one-night
bushel debit, and the paired aeration counterfactual are live and shared. The main gaps
are: (1) the Night predicate assumes a provisional 25 °C when a lot has no recorded
grain temperature; (2) the `silo_heating` event remains a proposal that never rolls; and
(3) the compact per-round observation shows the heating flag while hiding the assumed
temperature that produced it.

## Stage documents

| # | Stage | Document | Headline |
|---|-------|----------|----------|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | `get_storage_status` exposes moisture, wet-holding clock, heating flag and the labelled 25 °C assumption; the compact observation hides the assumption. |
| 2 | Threshold | [02-threshold.md](02-threshold.md) | Shared `siloHeatingRisk` applies 20/20/24 h grain and lower 15/15/12 h oilseed gates from the class stamped on the lot. |
| 3 | Night loss | [03-night-loss.md](03-night-loss.md) | A real bushel/value debit (0.2%/night) plus a balanced `losses`/`inventory` posting and a `SILO_HEATING` notice — notice and loss share one boolean. |
| 4 | Mitigation | [04-mitigation.md](04-mitigation.md) | `manage_storage aerate` / `dry_batch` move moisture, clock and stamped grain temperature and can clear the flag; humid air can re-wet. |
| 5 | Profit | [05-profit.md](05-profit.md) | Paired `ambient-humidity-aeration-farmer` lens is published (seed 3, +75,000c) but prices a proxy, not the real Night shrink; event gate is unwired. |

See [findings-and-fixes.md](findings-and-fixes.md) for severity-ranked findings and exact
file/symbol fixes.

## Resolved since the prior (matching) audit

The prior report in this folder (`findings-and-fixes.md`, dated Dec 16) is treated only as a
historical lead. Re-verified against current source:

- **Notice-only loss — resolved.** `market-system.ts` now debits real bushels and posts a
  balanced ledger entry; the notice reports realized cents (prior F1 wording).
- **Oilseed threshold in the loss predicate and alert — resolved.** The Night predicate
  and the observation slice both derive the oilseed flag from
  `storageQuality.handlingClass === 'oilseed'` and call the same `siloHeatingRisk`.
- **Paired aeration lens — resolved.** `ambient-humidity-aeration-farmer` now exists and is
  published in the committed artifact with `pass: true` (prior F3). It prices a proxy,
  which is now reported as its own finding.

## Evidence labels

- **source-verified** — read in this checkout (`src/`, `docs/reference/`).
- **committed-artifact** — committed doc/artifact (e.g. `docs/reference/scripted-year-baseline.json`).
- **runtime-probed** — executed here: **none** (tests and live-provider calls were forbidden;
  the fixed-seed dispatcher probe was skipped).
- **historical** — the prior report in this folder, used only as a lead.

All statements below are source-verified or committed-artifact unless labelled otherwise.
