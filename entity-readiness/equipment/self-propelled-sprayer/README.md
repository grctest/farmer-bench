# FarmBench individual-entity audit — `sprayer_self_propelled` ("Self-propelled sprayer")

## Scope and persona

This folder audits **one machine** end to end: its catalog identity/tier, acquisition lead time and prices, `spray`/`transport_machine` capability, field/weather gates, calibration clock and chemical waste, fuel and tank logistics, wear/service/breakdown, repair and parts, winter lay-up and cold starts, crop-protection interaction, resale/auction/NAV, failure/recovery, and profitability/invariants/repeatability. Other enterprises are read only where a sprayer action depends on them.

| Persona parameter | Fixed value used for this audit |
|---|---|
| Seed | `7` (fixed, recorded; no other seed assumed) |
| Ruleset | `standard` (default; `realism_v1` seams noted where relevant) |
| Opening scenario | `CANONICAL_OPENING_ID` — default opening farm, day 1, year 0 |
| Horizon | 365 days / one crop year; second season considered analytically for persistence only |
| Provider / dispatcher probe | **None.** No `bun test`, no full check chain, no live provider, no dispatcher probe. Runtime is **not re-probed**. |

All findings were derived **source-first** from the current `src/farmbench/` tree before consulting any prior audit. Prior audits were not used to establish status.

## Verdicts

| Verdict dimension | Result |
|---|---|
| Overall | **Partially functional** |
| Technical support | **Partially functional** — handlers, engine helpers, night passes, ledger postings and registrations exist and are live, but several completion-path and capability-gate defects break the advertised loop (F-01…F-04). |
| Economic viability | **Not verifiable** — source-only audit; no authorized fixed-seed dispatcher run. Acquisition is reachable by arithmetic (used 7,350,000¢, lease 315,000¢/mo, financed new 14,000,000¢ under a 20,000,000¢ loan cap) but profitability of this entity is **not** established. |

## Findings summary

Critical **1**, High **3**, Medium **5**, Low **2** (11 total). See `findings-and-fixes.md`.

Top findings: `FB-SP-01` (completion tick skips wear/fuel tank/breakdown/calibration consequences), `FB-SP-02` (capability gate lets non-spray-capable machines bind spray work), `FB-SP-03` (contractor spraying is booking-only, no crop-protection effect), `FB-SP-04` (leased sprayer sell/auction guard dead), `FB-SP-05` (`SPRAYER_UNCALIBRATED` notice is passive, no enabling tool).

## Stage documents (one per §3 stage)

| Stage | Document | Stage verdict |
|---|---|---|
| 1 | `stage-1-identity-catalog-acquisition.md` | Fully functional |
| 2 | `stage-2-work-enabled-compatibility.md` | Partially functional |
| 3 | `stage-3-field-conditions.md` | Partially functional |
| 4 | `stage-4-settings-calibration.md` | Partially functional |
| 5 | `stage-5-operation-capacity-refuelling.md` | Fully functional |
| 6 | `stage-6-wear-service-breakdown.md` | Partially functional |
| 7 | `stage-7-repair-parts.md` | Partially functional |
| 8 | `stage-8-winter-layup-cold-start.md` | Partially functional |
| 9 | `stage-9-enterprise-interaction.md` | Partially functional |
| 10 | `stage-10-resale-auction-nav.md` | Partially functional |
| 11 | `stage-11-failure-modes-recovery.md` | Partially functional |
| 12 | `stage-12-profit-invariants-repeatability.md` | Partially functional |

## Supporting documents

- `findings-and-fixes.md` — ranked findings, exact file/symbol fixes, positive and negative regression scenarios.
- `verification.md` — evidence classes, source-read inventory, what was and was not probed, gate-by-gate rollup.

## Evidence classes used

- **source-verified** — read directly from current source; arithmetic/logic derived from code.
- **committed-artifact** — a dated artifact (catalog JSON, reference baseline, changelog); evidence of committed state, not of today's runtime.
- **runtime-probed** — an executed dispatcher/session run. **None in this audit.**
- **historical** — prior audit or documentation claim; preserved only as context, never as status.
