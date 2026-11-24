# Stage 7 — Profit (v4)

**Intended behavior (lat.md).** A fixed-seed season should reward chore discipline and punish gaps through product and health (`lat.md/scoring.md`, `lat.md/agent-readiness.md`).

**Works now.** Chores charge real labour through the ledger, egg units can be collected and sold, and the published baseline improved from v3: seed 1 `profitCents: -478835, profitable: false`, seeds 2/3 positive (`docs/reference/scripted-year-baseline.json`); floor of 1 cent enforced at `scripts/check-reference-year.ts:13`.

**Broken / missing.** Missing chores carry no simulation penalty (no night pass, SC-05), chore state is inert (SC-02), the guardian walk is disconnected (SC-03), and chores never prevent neglect (SC-04). The egg chore loses money (SC-01). No chore-discipline A/B was re-executed in v4; the v3 conclusion that chores are not an economic edge is unchanged except for the smaller baseline loss.

**Exact fixes.** Implement the night pass and care-ledger stamping first, then re-run a chore-vs-neglect seed-1 comparison under the calibrated baseline. Keep profitability calibration as a separate external-data item; do not encode arbitrary chore constants.
