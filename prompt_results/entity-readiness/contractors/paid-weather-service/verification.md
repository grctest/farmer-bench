# Verification — `paid_weather_service` audit

## Evidence-class ledger

| Class | Used in this audit? | What it covers here |
|---|---|---|
| **source-verified** | Yes — primary class | All 14 findings, all 13 stage traces, exact symbol/line citations from current `src/` |
| **committed-artifact** | Yes, narrowly | `docs/reference/scripted-year-baseline.json` existence and the fact that its scripted driver never calls `subscribe`/`get_advice`; dated evidence, **not** proof of today's behavior |
| **runtime-probed** | **No** | Dispatcher probes not authorized; no fixed-seed run executed |
| **historical** | Yes, ID/probe preservation only | `agent-extra-readiness/information/{subscription-timeliness-farmer,information-roi-farmer,information-staleness-farmer,honest-advice-reader-farmer,forecast-skill-auditor-farmer}` — used to preserve IDs and suggest probes, never to establish current status |

## What was verified, and how

1. **Design docs** — all non-test `lat.md/*.md` files (excluding `lat.md/tests/**` and `lat.md/.cache/**`), root `README.md` and `CHANGELOG.md` were read. `plans/` and `deferred/` were not used for status.
2. **Source-first ordering** — findings were formed from current `src/` before prior audits were opened; where prior audits disagreed with current source, current source governs. Notably, historical `honest-advice-reader` F3 / `subscription-timeliness` F5 ("`adviceQualityMultiplier` has no caller") is **closed in current source**: `info-advice.ts:182` calls it. It is therefore not carried as a finding.
3. **Registry → dispatcher chain** — `TOOL_REGISTRY` (`tools/registry.ts:380-429`) → `providerVisibleTools` (`:520-522`) → `exportToolSchemas` (`:586-645`) → `availableToolsForState` (`:498-517`) → `validateToolArgs` (`runner/tool-validation.ts:39-71`) → `normalizeToolArgKeys` (`tools/registry-types.ts:276-317`) → `invokeTool`/`invokeToolCore` (`runner/dispatcher.ts:798-869,823-1528`) → handler.
4. **Handler → engine → settlement** — `info-advice.ts#invoke:54-272` and `info-economy.ts#subscribe:413-498` → `postLedgerEntry`/`payCash` (`engine/ledger.ts:132-191`, `tools/registry/info-common.ts:54-81`) → `state.finance.cashCents` → `scoring.ts:508` NAV raw sums.
5. **Caller search for every named helper** — `adviceObservation`, `adviceQualityMultiplier`, `adjustedRiskRate`, `ADVICE_FRESHNESS_DAYS`, `lastForecast*`, `workWindowGate`, `frostHarvestGate`, `forecastWeatherWithConfidence`, `paid_weather_service`, `weather_premium`. Results are recorded in the evidence matrices.
6. **Seven gates** were applied per stage; unwired helpers, constants and notices were not credited as loops (`ADVICE_FRESHNESS_DAYS` label, `lastForecast*` fields, and `observe-views.ts:925-928` are explicit examples).

## What was deliberately NOT done

- No `bun test`, no `bun run check` / full check chain, no live model provider, no dispatcher probe. Runtime behavior is marked **not re-probed** in every stage.
- No source, test, catalog, config or `lat.md/` file was modified. No sibling audit folder was touched.
- No seed-1/seed-3 profitability is attributed to this provider. The published reference's whole-farm profit (seed 3 positive; seeds 1–2 negative) is a committed artifact produced by a scripted driver that never invokes the advice tools.

## Gate-by-gate outcome

| Gate | Verdict | Decisive evidence |
|---|---|---|
| Exposed | Partial | One `get_advice` registration (`info-advice.ts:44-52`, `registry.ts:432-441`); schema omits accepted aliases (PWS-09) |
| Reachable | Pass | No hidden state/prerequisites; cash + owner-hour guards; free tools always available |
| Executed | Partial | Subscription and fee dispatch correctly; no weather-forecast execution (PWS-01) |
| Effective | Fail | No work-order/scheduler/settlement/scoring consumer of advice (PWS-03) |
| Observable + recoverable | Partial | Discovery via tool data; no alerts/opportunities; no stale rejection (PWS-02, PWS-10) |
| Settled + durable | Pass | Balanced postings, invariant hub, absolute-day expiry (stage 10/13) |
| Repeatable + economical | Fail | Idempotent subscription works; no value channel, no ROI evidence (PWS-04, PWS-12) |

## Final verdicts

- **Overall: Partially functional**
- **Technical support: Not functional**
- **Economic viability: Not verifiable** (source-verified structure indicates negative ROI)

## Reproducibility note

All cited line numbers are from the source tree read during this audit at `/workspace/farmer-bench`. If the tree changes, the finding IDs and stage conclusions should be re-derived source-first; historical probe outputs in `agent-extra-readiness/information/**` are dated and must not be reused as current status.
