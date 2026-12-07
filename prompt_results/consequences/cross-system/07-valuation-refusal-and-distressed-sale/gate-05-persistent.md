# Gate 05 — Persistent

Grade/hold/withdrawal stamps, default markers, standing, liens and receivables survive their
documented ticks, phases and crop years.

- Clock rollover clears nothing (`clock.ts:122-130`).
- Holds are absolute-tick (`food-safety.ts:467`); standing is keyed and validated on reload
  (`state/invariants-standing-reload.ts:81-89`); receivables settle through
  `settleDueCollections` (`marketing-contracts.ts:1002`).
- Liens persist until `recordLienRelease` (`lender.ts`).
- Grade stamps ride the lot (`state/storage-state.ts`).

Verdict: **pass** (source-verified persistence).
