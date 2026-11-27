# Stage 4 — Named deadlines

**Claim under test:** confirm named contract dates, lease notices and RMA cutoffs use a much longer (~60-day) horizon.

**Source-verified.** `src/farmbench/engine/observe-alerts.ts#namedDeadlines` (lines 408–632+) emits: open/pending contract delivery and payment dates with enabling tools `schedule_delivery`/`get_contract_settlement` (lines 436–464); option/futures expiries with `settle_option`/`close_position` (lines 465–485); term-loan dues with `get_upcoming_obligations` (lines 486–495); RMA sales-closing, acreage-report, premium-due and dec10-cutoff dates (lines 496–526); per-policy RMA dates (lines 527–549); certification expiry/reinstatement (lines 550–573); lease notice and renewal (lines 574–590); negotiation expiry (lines 591–607); lease-rent payables via `upcomingObligationItems(state, 60)` (lines 608–619); and non-crop program dates (lines 620+). Enabling tools are passed through `validateRegisteredToolReference` (lines 422–434). `buildObservationTail` filters this set to `daysUntil >= -7 && <= 60` (observe-views.ts lines 2942–2946), which is the intended long horizon.

**Runtime-probed.** `--seed 1`, day 1: `namedDeadlines` produced `insurance:rma:dec10_cutoff` with kind `insurance_dec10_cutoff`; at day 300 the same named entry had `daysUntil: 44` and coexisted with a second entry of the same id (see stage 5). Lease/contract deadlines were present in the tail output at day 1 (`lease_rent:...`, `filing:insurance_sales_closing`).

**Verdict:** PASS — 60-day named horizon works; `lat.md/tools.md#Observations` line 30 ("contract, insurance, certification, lease and compliance dates on a 60-day horizon") is source-verified.
