# Power export meter (`power_export_meter`) — individual-entity readiness audit

**Overall verdict: Partially functional.**

| Result | Summary |
|---|---|
| Technical support | Source-verified end-to-end: metered kWh from a solar/wind site settlement flows through the 50% grid-export share onto a state export meter; `powerExportQuoteCents` prices that meter at the 8¢/kWh tariff; `sell_power_export` / `settle_power_export` post cash once behind a ledger once-key with lien and grid-down gates; status/observation disclose meter, quote and due day; specific non-destructive rejections cover the failure paths; invariants and year-boundary persistence hold. Two gaps remain source-visible: the unsettled export receivable is not priced into NAV, and there is no proactive settlement deadline/alert. |
| Economic viability | Not established at runtime. Source-derived arithmetic proves the formula `cash = round(round(kwhGenerated × 0.5) × 8)` and that a second year re-credits and re-settles, but no fixed-seed 365-day dispatcher run was executed, so no profitability claim is made. |

## Entity and persona

- **Entity:** one state-owned grid-export meter (`POWER_EXPORT_CENTS_PER_KWH = 8`, `POWER_BUY_CENTS_PER_KWH = 8`, `ENERGY_GRID_EXPORT_SHARE = 0.5`). Not a purchasable asset and not a field conversion.
- **Persona:** an agent running a full 365-day season with surplus power from an existing solar or wind site; reads the meter, applies the 50% share and 8¢/kWh price, settles once, verifies receivable and observation.
- **Seed / ruleset / opening / horizon:** ruleset `realism_v1`; proposed fixed seed `power-export-audit-1`; opening = farm with one converted solar/wind energy site and a live grid; horizon = 365 days (one crop year) with a second year for repeatability. **No seed was actually executed** — this is a source-only audit; the seed is recorded, not probed.

## Stage index (prompt §3 stages 1–9)

| # | Stage | Verdict | Document |
|---|---|---|---|
| 1 | Identity and metering authority | Fully functional | [01-identity-and-metering-authority.md](01-identity-and-metering-authority.md) |
| 2 | Meter crediting from an upstream site | Fully functional | [02-meter-crediting-from-upstream-site.md](02-meter-crediting-from-upstream-site.md) |
| 3 | Quote and price authority | Fully functional | [03-quote-and-price-authority.md](03-quote-and-price-authority.md) |
| 4 | Settlement and once-only posting | Fully functional | [04-settlement-and-once-only-posting.md](04-settlement-and-once-only-posting.md) |
| 5 | Enabling tools and phase gates | Fully functional | [05-enabling-tools-and-phase-gates.md](05-enabling-tools-and-phase-gates.md) |
| 6 | Outage and grid interaction | Fully functional | [06-outage-and-grid-interaction.md](06-outage-and-grid-interaction.md) |
| 7 | Observation and alerts | Partially functional | [07-observation-and-alerts.md](07-observation-and-alerts.md) |
| 8 | Failure modes and recovery | Fully functional | [08-failure-modes-and-recovery.md](08-failure-modes-and-recovery.md) |
| 9 | Profit, invariants and repeatability | Partially functional (runtime not verifiable) | [09-profit-invariants-and-repeatability.md](09-profit-invariants-and-repeatability.md) |

## Companion documents

- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings, exact file/symbol fixes, paired regression scenarios, and resolved-since-prior-audit items.
- [verification.md](verification.md) — evidence classes, sources inspected, probes (none), and limits.

## Evidence / scope notes

- Source-only audit: no `bun test`, no full check chain, no live model provider, and no fixed-seed dispatcher probe (operator did not authorize one). Runtime behavior was **not re-probed**.
- Findings count: **Medium 2**; Critical 0, High 0, Low 0 (two additional low-impact drift observations are recorded in `verification.md` without severity).
- Prior report in this folder was treated as a historical lead only; current status is re-derived from current source. See "Resolved since prior audit" in `findings-and-fixes.md`.
