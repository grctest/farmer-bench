# 7 — Profit (prompt 72)

**Verdict: Not established** (source-verified; runtime not re-probed).

Mechanics available for a profitable loop: cull receipts (cash now on
sell/cull/auction; receivables→cash at Night pickup for processor doors,
default +14d for `send_to_processing` via `processorPickupFromSale`),
replacement cost 200000¢/dairy head + starter, milk accrual resumes only
after purchase + 6-day standstill does **not** block production (only sale),
empty stalls accrue nothing. Terminal NAV counts herd head/health/condition
(`livestockNavValueCents`) and ledger receivables at face until pickup.

Why no strategy verdict is possible source-only: (i) DC-01 lets a disciplined
buyer start replacements at peak lactation for the dry price — any
"disciplined vs overpaying" comparison is dominated by whether the exploit
arg is used; (ii) DC-03 makes the same cull worth different cash by outlet
choice (undiscounted `cull_livestock` vs class-discounted sell), so
"best outlet" routing is arbitrage, not husbandry; (iii) processor receipts
lag 0–14+ days at slot capacity, so year-end turnover can strand receivables
in NAV at face with the livestock already gone. A fixed-seed 365-day run
comparing disciplined/overholding/overpaying arms was **not** performed;
generic reference profitability (README, committed-artifact) is a different
driver and proves nothing here.
