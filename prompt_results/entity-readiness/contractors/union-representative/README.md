# Union representative (`union_rep`) — entity audit

Audit of the FarmBench `union_rep` paid specialist as an end-to-end simulated
provider. Prompt: `prompts/plan-prompt/contractors-15-union-representative.md`.
Re-derived from current `src/` and `lat.md/` on 2026-12-28.

## Verdict

**Fully functional.** Re-verified 2026-12-31: all nine audit findings
(URN-01..URN-09) are implemented or confirmed enforced in current source and
covered by targeted regression tests plus a Night payroll probe. The original
audit-time verdict and evidence below are kept for traceability.

- **Technical support:** the consultation surface is complete and coherent for
  the `union_rep` (single registry entry + closed direct-booking schema, 5,000¢
  fee, 1-day published lag, 0.80 accuracy / 0.06 bias, deterministic reply,
  balanced ledger debit, cancellation refund/forfeiture, state invariants, a
  live payroll gate and a fresh-review payroll grace). Defects fixed:
  the ready-reply `enablingTool` names `pay_payroll` (URN-01), the published
  arrival day is the usable day (URN-04), second-opinion clearance releases the
  payroll gate (URN-03), booking errors forward the engine's reason payload
  (URN-05), same-tick sealed-year bookings return a domain rejection (URN-06),
  legacy freshness agrees across alerts and the gate (URN-07), docs match the
  payroll gate + grace (URN-08), and `consult_union_rep` is front-loaded in the
  text tool list (URN-09).
- **Economic result:** a fresh confident review now has a real positive
  outcome — `UNION_PAYROLL_GRACE_DAYS` (2 days) of payroll-deadline grace
  through `unionRepPayrollGraceDays`, consumed by the Night payroll aging pass
  — while a stale or verification-advising reply still blocks `pay_payroll`
  (URN-02). See `findings-and-fixes.md#Implementation status`.

**Audit-time verdict (2026-12-28, superseded):** Partially functional —
source-verified only; no fixed-seed dispatcher probe was executed.

## Fixed context

| Field | Value |
|---|---|
| Seed | not exercised (source-only audit; no probe run) |
| Ruleset | `realism_v1` (default standard systems) |
| Opening scenario | `buildStartingState(loadCatalogBundle())` opening state |
| Horizon | 365-day crop year (year 0), phases `morning/afternoon/evening/night` |

## Evidence classes

- **source-verified** — read directly from current `src/` or `lat.md/` this pass.
- **committed-artifact** — only referenced as dated context; not treated as
  current proof.
- **runtime-probed** — none in this pass.
- **historical** — prior audit IDs retained for traceability.

## Stage results

| # | Stage | Result |
|---|---|---|
| [01](01-identity-service-id-discovery.md) | Identity, service ID, discovery | Fully functional |
| [02](02-what-it-does-vs-records.md) | What it does vs what it records | Partially functional |
| [03](03-best-time-to-engage.md) | Best time to engage | Partially functional |
| [04](04-worst-time-and-lag.md) | Worst time and lag consequences | Partially functional |
| [05](05-booking-lead-time-capacity.md) | Booking, lead time, capacity | Fully functional |
| [06](06-pricing-and-reputation.md) | Pricing and reputation | Fully functional |
| [07](07-service-quality-and-gates.md) | Service quality and gates | Partially functional |
| [08](08-cancellation-penalties-failures.md) | Cancellation, penalties, failures | Partially functional |
| [09](09-interactions-with-farm-state.md) | Interactions with farm state | Fully functional |
| [10](10-settlement-ledger-nav.md) | Settlement, ledger, NAV | Fully functional |
| [11](11-standing-and-reputation.md) | Standing and reputation | Fully functional (standing-neutral) |
| [12](12-profit-and-repeatability.md) | Profit and repeatability | Partially functional |
| [13](13-invariants-guards-durability.md) | Invariants, guards, 365-day durability | Partially functional |
| — | [findings-and-fixes.md](findings-and-fixes.md) | 9 findings (1 High, 3 Medium, 5 Low) |
| — | [verification.md](verification.md) | Symbol/anchor verification and method |

> Stage verdicts above are the original audit-time results. Post-implementation
> status (2026-12-31): every flagged stage is addressed and verified; see
> [findings-and-fixes.md](findings-and-fixes.md) "Implementation status" and
> [verification.md](verification.md) "Post-implementation verification".

## Prior items re-checked (not re-reported as open)

- **H-1 resolved:** `consult_union_rep` is a closed schema admitting
  `brief`/`question` (anyOf) and `requestKey`/`key`/`letterId`.
- **H-2 resolved:** `requestKey` dedupes a repeated booking so it charges once.
- **S-02 resolved:** `cancelConsultation` reverses any booking standing (the
  union rep has none to reverse — correct).

## Method

Source-first: read the required `lat.md/` documents, traced
`TOOL_REGISTRY` → `providerVisibleTools`/`exportToolSchemas` →
`availableToolsForState` → handler → engine mutation → Night caller →
observation → ledger/scoring → invariants. No `bun test`, check chain, or live
provider was run; runtime behaviour is marked not re-probed.
