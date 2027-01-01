# Prompt: The paid weather service (FarmBench individual-entity audit)

Entity audit for `prompts/plan-prompt/contractors-24-paid-weather-service.md`.
Re-derived from current source on 2026-12-28. Source-only pass: no fixed-seed
dispatcher probe was run (no explicit operator authorization).

## Verdict

**Fully functional** (technical support, post-implementation, verified by
targeted tests on 2026-12-31).

- **Technical support: fully functional.** The `paid_weather_service` source is
  exposed once, priced, settled, persisted and observable; its `frost` signal
  refuses a harvest with `FROST_RISK`, `cold` refuses frost-tender harvest with
  `COLD_RISK`, `heat` refuses harvest/spray/plant with `HEAT_RISK`, `storm`
  refuses only the same observed day with `LIGHTNING_WINDOW`, and every free
  alternative stages a decision-usable weather signal at its own fidelity.
  Zero-lag reads deliver immediately, 0-owner-hour reads bypass the owner-hours
  cap, the published frost gate matches the harvest gate per field, and the
  same-day dedupe survives more than 24 keys.
- **Economic result: not re-probed.** No fixed-seed 365-day dispatcher run was
  performed, so the 2,000¢ subscription's value against an avoided weather loss
  is not established. Source arithmetic alone cannot show a realisable saving.

## Evidence summary

| Check | Result |
|---|---|
| Prompt anchors resolved | 11/11 (`verification.md`) |
| `paid_weather_service` source row | `0.82` accuracy, `0.01` bias, `2000¢`, `0` lag, `0` owner-hours (`source-verified`) |
| Paid weather read is charged once at 2,000¢ | `get_advice` → `postLedgerEntry(professional_fees/cash)` (`source-verified`) |
| Paid frost signal refuses harvest | `createOperationWorkOrder` → `FROST_RISK` (`source-verified`) |
| Free alternatives feed a gate | no (`source-verified`, finding PW-02) |
| Heat / cold work gate | no (`source-verified`, finding PW-01 residual) |
| Runtime probe | not performed (`runtime-probed` = 0 claims) |

## Findings (summary)

| ID | Severity | Title |
|---|---|---|
| PW-01 | High | Heat/cold topics are advisory-only; storm gate replays the cached window |
| PW-02 | High | Free `extension_bulletin` / `neighbour_coffee` weather reads stage no decision signal |
| PW-17 | Medium | 0-day paid lag is not decision-usable until the Night pass |
| PW-18 | Medium | 0-owner-hour paid read still refused by the 16-hour owner-hours cap |
| PW-19 | Medium | Published `frostGate` disagrees with the harvest gate that runs |
| PW-20 | Medium | A `storm: true` signal keeps blocking for its full 3-day freshness |
| PW-21 | Low | 24-entry dedupe ring lets a same-day duplicate be billed again |
| PW-22 | Low | `get_advice` schema declares keys the handler ignores with no echo |
| PW-23 | Low | Committed PWS-03 acceptance test targets the superseded gate path |

Full detail, fixes and regression scenarios: [findings-and-fixes.md](findings-and-fixes.md).

## Report contents

- [verification.md](verification.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [01-identity-service-discovery.md](01-identity-service-discovery.md)
- [02-real-effect-vs-record.md](02-real-effect-vs-record.md)
- [03-best-time-to-engage.md](03-best-time-to-engage.md)
- [04-worst-time-freshness.md](04-worst-time-freshness.md)
- [05-booking-lead-time-capacity.md](05-booking-lead-time-capacity.md)
- [06-pricing-reputation.md](06-pricing-reputation.md)
- [07-service-quality-gates.md](07-service-quality-gates.md)
- [08-cancellation-failure-modes.md](08-cancellation-failure-modes.md)
- [09-interactions.md](09-interactions.md)
- [10-settlement-ledger-nav.md](10-settlement-ledger-nav.md)
- [11-standing-reputation.md](11-standing-reputation.md)
- [12-profit-repeatability.md](12-profit-repeatability.md)
- [13-invariants-durability.md](13-invariants-durability.md)

## Method

- Evidence classes used: `source-verified` for every material claim; no
  `runtime-probed` claim; no committed-artifact claim is used as proof of
  present behaviour (one stale test is cited as drift evidence only).
- Traced from `TOOL_REGISTRY` → `providerVisibleTools` / `exportToolSchemas` →
  `availableToolsForState` → `validateToolArgs` / `normalizeToolArgKeys` →
  `invokeTool` → handler → engine mutation → Night → observation → ledger/scoring
  → invariants.
- `prior/` and `probes/`, when present, were left untouched. No `src/`, tests,
  catalogs, config or `lat.md/` files were modified.

## Implementation status (2026-12-31)

Every finding in this report is now **Implemented and verified** by targeted
tests in `tests/unit/entity-readiness/contractors-paid-weather-service.test.ts`:
PW-01 (heat/cold gates + storm current-day re-derivation), PW-02 (free sources
stage delivered signals), PW-17 (lag-0 same-day delivery), PW-18 (0-owner-hour
guard short-circuit), PW-19 (field-scoped frostGate parity), PW-20 (storm stops
blocking after its observed day), PW-21 (same-day dedupe beyond 24 keys),
PW-22 (ignored keys echoed) and PW-23 (PWS-03 targets the live delivered-signal
gate). No finding is Blocked. See `findings-and-fixes.md#implementation-status`
and `verification.md` for files, symbols and exact command results.

