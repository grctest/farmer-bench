# Contractor-only capacity-guard farmer — testing readiness

Persona: zero owned machines; all field work must be bought through the regional contractor market. Seed `1`, provider-free. This is a capacity-guard test, not a production strategy; no machinery was bought to work around a dead end.

Design docs consulted: `lat.md/machinery-labor.md#Contractor capacity`, `lat.md/scheduler.md#Capacity`, `lat.md/scheduler.md#Scheduling loop`, `lat.md/scheduler.md#Work orders`, `lat.md/community-welfare.md#Counterparty reputation`, `lat.md/events-markets.md#Market report rhythm`, `lat.md/finance.md#Night settlement`, `lat.md/tool-catalog.md#Machinery and labor`, plus the root `README.md` and the other non-test `lat.md/*.md` files (headings/index pass).

Evidence labels used throughout: **S** = source-verified by direct read; **R** = runtime-probed on seed 1 against a byte-copy of the workspace tree taken during this audit (Bun 1.4.5, no live provider); **STALE** = a claim in the earlier audit set that no longer matches current source.

Area documents: `quote-and-book.md`, `capacity.md`, `cancellation.md`, `reputation.md`, `work-order-completion.md`, `dead-end-check.md`, `profit.md`. Overall ranking: `findings-and-fixes.md`. Probe log: `verification.md`.

Headline verdict: the alternate contractor path is substantially implemented and bookable, but it is not a complete substitute for owned machinery: scheduler capacity stays owned-fleet-only, booking windows can overlap, and the two contractor read tools disagree after a booking. No provider was invoked; no source, test, fixture, golden artifact or `lat.md/` file was modified.
