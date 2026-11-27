# Market analyst — individual-entity readiness audit

Audit target: the single `market_analyst` information provider (`PUBLISHED_ADVICE_SOURCES` kind `analyst`, accuracy 0.60, bias 0.10, 50,000¢ fee, 1-day lag, 0.25 owner-hours, `sellsRecommendation: false`) and the report/forecast/pricing/reputation surface attributed to it. Everything else is out of scope except where a marketing decision directly depends on a price, a standing band, or the fee.

## Verdicts

| Scope | Verdict |
|---|---|
| Overall | **Partially functional** |
| Technical support | **Partially functional** (source-verified; runtime not re-probed) |
| Economic viability | **Not verifiable** from source-only (no fixed-seed advice-led dispatcher probe; no decision path to measure) |

The analyst is genuinely exposed once, reachable in every phase, charges a fixed 50,000¢ through a balanced ledger posting, and its 0.60/0.10 parameters demonstrably shape a noisy observation. However, the paid read returns only one scalar observation and never persists a decision-usable signal; the advertised 1-day lag is a label rather than delayed delivery; duplicate requests double-charge; and the advertised price-spike/supply-shock/basis/HTA/options/buyer-reputation content has no handler path. Core advertised capability is therefore advisory-only.

## Evidence policy and persona record

- **Source-first:** all findings were re-derived from current `src/` before consulting prior audits. Prior audits were consulted only to preserve finding IDs (MA-01..MA-09 mirror the advisory-signal/lag/observation/calibration lineage) and are labelled **historical**.
- **Evidence classes used:** `source-verified` (current file/symbol read), `committed-artifact` (dated published artifact), `historical` (prior audit), `runtime-probed` (none in this audit). Dispatcher probes were **not authorized** and were not run; runtime is **not re-probed**. No runtime success is claimed.
- **Not run:** `bun test`, the full check chain, any live model provider, any dispatcher probe.
- **Persona record for any evidence used:** ruleset `standard`; opening scenario `scripted_farm_year` / `createRun` opening state; horizon 365 days (1,460 ticks); seeds 1–3 are referenced only through the committed artifact `docs/reference/scripted-year-baseline.json` (`driver=scripted_farm_year`, `ruleset=standard`, `days=365`, `years=1`) as **committed-artifact** evidence — not as proof that the analyst works today or that any seed is profitable because of advice.
- **Material source comment:** the published source table labels accuracy/bias "provisional and unverified" (`src/farmbench/engine/info-network.ts:41-46`).

## Stage index

| Stage | File | Stage verdict |
|---|---|---|
| 1. Identity, service ID, discovery | [stage-01-identity-discovery.md](stage-01-identity-discovery.md) | Partially functional |
| 2. Does vs. only records | [stage-02-does-vs-records.md](stage-02-does-vs-records.md) | Not functional |
| 3. Best time to engage | [stage-03-best-time.md](stage-03-best-time.md) | Partially functional |
| 4. Worst time / lag consequences | [stage-04-worst-time-lag.md](stage-04-worst-time-lag.md) | Not functional |
| 5. Booking, lead time, capacity | [stage-05-booking-capacity.md](stage-05-booking-capacity.md) | Partially functional |
| 6. Pricing and reputation | [stage-06-pricing-reputation.md](stage-06-pricing-reputation.md) | Partially functional |
| 7. Service quality and gates | [stage-07-quality-gates.md](stage-07-quality-gates.md) | Partially functional |
| 8. Cancellation, penalties, failures | [stage-08-cancellation-failures.md](stage-08-cancellation-failures.md) | Partially functional |
| 9. Fields/herds/machines/staff | [stage-09-interactions.md](stage-09-interactions.md) | Fully functional |
| 10. Settlement, ledger, NAV | [stage-10-settlement-nav.md](stage-10-settlement-nav.md) | Partially functional |
| 11. Standing and reputation | [stage-11-standing-reputation.md](stage-11-standing-reputation.md) | Partially functional |
| 12. Profit and repeatability | [stage-12-profit-repeatability.md](stage-12-profit-repeatability.md) | Not verifiable |
| 13. Invariants, guards, 365-day durability | [stage-13-invariants-durability.md](stage-13-invariants-durability.md) | Partially functional |

## Cross-cutting documents

- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings Critical/High/Medium/Low with exact symbol fixes and positive/negative regressions.
- [verification.md](verification.md) — gate coverage, source callers searched, what was and was not verified, and evidence-class ledger.

## Finding counts

Critical 1 · High 3 · Medium 4 · Low 1 (9 total). See [findings-and-fixes.md](findings-and-fixes.md).

## Scope guardrails observed

No audit of every marketing channel, every advice source, other specialists, farm operations, or household/succession. No source, test, catalog, config, `lat.md/`, or sibling output folder was modified. All findings are about the analyst or the advice seams it directly depends on.
