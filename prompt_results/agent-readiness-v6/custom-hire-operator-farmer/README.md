# 26 — Custom-hire operator (selling field services): audit index

- Prompt: `prompts/scenario-prompts/26-custom-hire-operator-farmer.md`
- Evidence: `seed=not re-probed (source-only audit)`, `rulesetId=single mode (README)`, `opening scenario=not re-probed`, `horizon=365 days`
- Runtime: **not re-probed** (no tests/scripts/providers). Claims labelled **source-verified**, **committed-artifact**, or **historical**.
- Overall verdict: **Partially functional**
- Technical support: **Partially functional** — contractor booking/Night settlement, fleet acquisition, refuel/repair/shop maintenance execution are source-wired, but the flagship `accept_custom_job` revenue path settles cash without performed work, with caller-supplied completion/lateness.
- Economic viability: **Not established** — the accept path charges no fuel/labour/wear/travel, caps are per-path (double-countable across the two revenue paths), and no persona-specific 365-day run is recorded. Generic reference profitability is not persona profit (`README.md`: scripted year unprofitable seeds 1–3, **committed-artifact**).

## Documents

| Stage (§3) | File | Gate verdict |
|---|---|---|
| 1 Orientation | `01-orientation.md` | Partially functional |
| 2 Capital | `02-capital.md` | Fully functional (source-level) |
| 3 Booking | `03-booking.md` | Partially functional |
| 4 Delivery | `04-delivery.md` | Partially functional (accept path fails) |
| 5 Revenue | `05-revenue.md` | Partially functional (caller-trusted completion) |
| 6 Standing | `06-standing.md` | Partially functional |
| 7 Profit | `07-profit.md` | Not verifiable (economics) |
| Findings | `findings-and-fixes.md` | F26-01…F26-07 (F26-01 verified fixed; F26-02 lead mostly not reproduced) |
| Verification | `verification.md` | Caller/dispatcher checks and dead-symbol scan |

## §1 coverage

Read: `README.md`, `CHANGELOG.md`, `lat.md/enterprise-economics.md` §Ancillary income + §Upkeep, insurance, and lending, `lat.md/machinery-labor.md` §§Machinery wear/Fuel and logistics/Inputs and upkeep/Acquisition and auctions/Contractor capacity/Shop, parts and preventive maintenance, `lat.md/community-welfare.md` §§Community standing/Counterparty reputation, `lat.md/finance.md` §§Ledger/Night settlement/Credit and debt, `lat.md/finance-night.md`, `lat.md/scheduler.md` §§Capacity/Scheduling loop/Carry-over and resume, `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tool-domains.md`. `lat.md/agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`, `navigation.md` do not exist as direct files in this checkout (directory listing verified).

## Headline findings

- **F26-03 (High):** `accept_custom_job` pays published revenue with no work evidence; its field-effect lookup keys on `neighbour:<id>` clientIds that are not field ids, so typical offers settle cash with no work order, machine, fuel, or wear.
- **F26-04 (High):** Completion and lateness are caller-supplied in both revenue paths (`completed`, `daysLate` forwarded by the tool handlers; omitted = clean/on-time), so liability and standing hits are avoidable by omission.
- **F26-05 (High):** `post_custom_offer` lets the caller author rate/units and self-grant `custom_work_licence`; the two revenue paths keep separate phase/season cap ledgers, so caps are bypassable across paths.

Prior leads re-derived: F26-01 (prompt: fixed) — **verified fixed** (`custom_harvest → combine_harvest` preserved); F26-02 (prompt: still open Low, no hand schema/fallback) — **mostly not reproduced**: no hand-written schema, but the generated fallback JSON array for both tools admits `offerId`/`offer_id`/`hours`/`completed`/`daysLate` (window-grep verified).
