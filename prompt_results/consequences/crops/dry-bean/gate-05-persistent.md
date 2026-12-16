# Gate 5 — Persistent (dry_bean)

Verdict: **Pass (source-derived; not re-probed).**

- The `cropStand` survives Day-365 rollover (clock-only rollover; no `cropStand` clearing) and blocks replanting unless failed (`src/farmbench/tools/registry-work-order-planting.ts:793`).
- A prior unharvested dry-bean year persists as `unharvested_dry_bean` in bounded field history and imposes a 0.06 haircut per marker (floor 0.82) on a same/host-group successor (`src/farmbench/engine/field-history.ts:733-736,745`).
- Rotation pathogen pressure persists across the three-year rotation (last four seasons read), and hot-bin state, sample-grade lots and receivables persist in inventory/ledger.

Evidence: source-verified.
