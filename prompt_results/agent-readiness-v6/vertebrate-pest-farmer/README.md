# 62 — Vertebrate-pest farmer audit

Verdict: **Partially functional**
Technical: **Partially functional** (scout→install→factor chain live; scouting activates hidden damage, M-62-1)
Economic: **Not verifiable / not demonstrated** — treatment-decision economics overstate settled damage (see 05/07); no fixed-seed persona run re-probed.

Method: source-first TOOL_REGISTRY→schemas→availability→validate→invokeTool→handler→engine→agronomy→observation/Night complaints→ledger/NAV→invariants. Docs: §1 lat list via direct reads (`lat_locate` found no sections), README.md, CHANGELOG.md. Runtime **not re-probed**; claims labelled source-verified/committed-artifact/historical.

Resolved (prompt notes, re-verified, not re-reported): M-62-2 `wildlifeTreatmentDecision` real fields + `get_wildlife_status` publishes them + `install_wildlife_control` accepts enforcePayback-by-default (advisoryOnly bypass); stale status pressure (`freshWildlifeObservation` backs status); catalogue hidden→`WILDLIFE_CONTROLS` published (wildlifeControlCatalogue + observe catalogue).

Still open: M-62-1 confirmed at `recordWildlifeObservation`/`wildlifeFieldFactor`. New: N62-1..N62-5 in findings-and-fixes.md.

| Stage | Doc | Gate |
|---|---|---|
| 1 Orientation | 01-orientation.md | Partial |
| 2 Scouting | 02-scouting.md | Partial |
| 3 Controls | 03-controls.md | Pass (discovery) |
| 4 Installation | 04-installation.md | Partial |
| 5 Efficacy | 05-efficacy.md | Partial |
| 6 Alerts/standing | 06-alerts-standing.md | Partial |
| 7 Profit | 07-profit.md | Not verifiable |

Probe not run: would be seed 1, single ruleset, 365d. No profitability claim made.
