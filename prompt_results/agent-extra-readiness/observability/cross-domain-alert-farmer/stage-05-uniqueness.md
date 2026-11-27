# Stage 5 — Uniqueness

**Claim under test:** confirm duplicate ids are collapsed without losing distinct alerts.

**Source-verified.** The fan-in at `src/farmbench/engine/observe-views.ts#buildObservationTail` lines 2867–2931 has **no dedup**: each feed's alerts are spread into one array, mapped, and sorted by `alertPriority`/`byId`. A `byId` tie-break orders duplicates but does not remove them. `src/farmbench/engine/observe.ts#buildObservation` line 2657 spreads `cashFlowAlerts` without dedup as well. So there is no uniqueness guarantee in the current source.

**Runtime-probed.** `--seed 1`, day 1: 16 alerts, 16 distinct ids (no duplicates observed). This is an absence of counter-evidence, **not** proof of a uniqueness mechanic. A separate duplicate-id defect was observed in the sibling `deadlines` slice (two `insurance:rma:dec10_cutoff` entries on days 284–350; see the deadline-horizon audit), showing that id duplication is a real risk in observation assembly.

**Verdict:** FAIL — claim is unimplemented, though not triggered in the probed day-1 alert set. Finding F2 (Medium, latent).
