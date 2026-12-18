# Market data terminal (`market_terminal`) — entity-readiness audit

- Prompt: `prompts/plan-prompt/sensor-05-market-data-terminal.md`
- Scope: the `market_terminal` installed sensor in `src/farmbench/engine/info-sensors.ts#SENSOR_CATALOG` — does a purchased farm-wide terminal become a live, published-accuracy input that reduces price-advice noise on covered reads, rather than a stored field nobody consults?
- Evidence frame (recorded, **not executed**): seed `1`, `standard` ruleset, default opening scenario, 365-day horizon, four-phase clock.
- Method: source-first static audit of current source and permitted docs. No `bun test`, no full check chain, no live model provider. **No fixed-seed dispatcher probe was authorized or run; runtime behavior was not re-probed.**
- Evidence classes: **source-verified** (current files/symbols), **committed-artifact** (historical/dated evidence), **runtime-probed** (none in this audit), **historical** (prior-audit text used only as a lead).

## Overall verdict

**Partially functional** — the core loop is source-verified end to end: the terminal is a priced farm-wide device, its catalog 0.7 multiplier is a live input to price-advice fidelity, a fresh state-derived signal can move a `sell_spot` quote only inside a 100 bps cap, and purchase/NAV settle once. Two non-blocking drifts remain: a bundled sensor catalog that omits the terminal and disagrees on prices (Medium), and a misleading `fieldId` echo in the buy result (Low). No runtime success is claimed.

- **Technical support:** core loop present and live; two non-blocking data/echo defects. No core-loop blocker, state corruption or harness-crash path found.
- **Economic result:** **not established.** Catalog price 12,000 cents, 1,825-day (5-year) published life, 0.7 noise multiplier, 0.5 install owner-hours; the sale effect is capped at 1%. Value-of-information was traced, not measured; no fixed-seed 365-day run was performed.

## Findings by severity

| Severity | Count | IDs |
|---|---|---|
| Critical | 0 | — |
| High | 0 | — |
| Medium | 1 | F-MT-04 |
| Low | 1 | F-MT-05 |

Details and exact fixes: [findings-and-fixes.md](findings-and-fixes.md) (includes the **Resolved since prior audit** subsection).

## Stage documents (one per section-3 stage)

| # | Stage | Verdict | Document |
|---|---|---|---|
| 1 | Catalog identity and acquisition | Fully functional | [stage-1-catalog-identity-and-acquisition.md](stage-1-catalog-identity-and-acquisition.md) |
| 2 | Farm-wide install | Fully functional | [stage-2-farm-wide-install.md](stage-2-farm-wide-install.md) |
| 3 | Noise reduction authority | Fully functional | [stage-3-noise-reduction-authority.md](stage-3-noise-reduction-authority.md) |
| 4 | Decision reach | Fully functional | [stage-4-decision-reach.md](stage-4-decision-reach.md) |
| 5 | Settlement and recurrence | Fully functional | [stage-5-settlement-and-recurrence.md](stage-5-settlement-and-recurrence.md) |

[verification.md](verification.md) records the method, evidence frame, files inspected and limits. `stages.md` is a legacy index retained for filename compatibility and points to the five documents above.
