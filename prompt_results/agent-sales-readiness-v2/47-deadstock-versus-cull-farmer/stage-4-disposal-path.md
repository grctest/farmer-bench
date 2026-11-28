# Stage 4 — Disposal path

The agent can dispose of deadstock and the action posts a real cost; no cash is ever credited.

**Verified `[SV][RP]`.** `husbandry_task` (`tools/registry/animal-care.ts:301`) handles `task:'dispose'` at `:584-677`: validates `method` against `renderer`/`compost`, checks a fresh bedding pile for compost (`COMPOST_COLD` otherwise), charges 5,000c renderer or 1,500c compost through `payCost`, and records the dispose care task so `pairedDisposalClear` stops the deadline clock. Seed-1 probe: `husbandry_task {herdId:'H-001', task:'dispose', method:'renderer'}` returned `OK` with `disposal.methodCents:5000`, `code:'DISPOSAL_ROUTINE'`, `fineCents:0` — a debit, never phantom revenue.

**Fix.** None for settlement; only the observation hint from stage 1 needs correcting.
