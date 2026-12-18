# Stage 9 — Interaction with fields, herds, machines and staff

**Stage verdict: Pass.** The lawyer binds no work order, machine, field or herd, has no capacity or labour prerequisite, and its only state effects are the consultation record, the fee posting/cash update and notices. It is a pure service purchase over persisted clock, cash and ledger state.

Audit frame: seed `farmbench-lawyer-audit-2026` · ruleset `standard` · opening scenario: shipped default home-place farm · horizon 365 days. No runtime probe.

## Evidence matrix

| # | Claim | Class | Exact source |
|---|---|---|---|
| 1 | The registry entry has no `available` predicate and no `prerequisite`; it is admitted by phase alone | source-verified | registry/consultation.ts:59-357; registry.ts:1053-1088 |
| 2 | `manage_consultation` is not in `EXTERNAL_LABOR_GATED_TOOLS`, so the external-labor policy cannot block it | source-verified | `tool-codes.ts:93-100`; dispatcher.ts:1194-1207 |
| 3 | `requestConsultation` reads only clock, finance cash, ledger, existing consultations and (for the health topic) livestock; the lawyer path touches none of fields, machines, labour, inventory or herds | source-verified | consultation.ts:367-586 (health-only livestock check :399-411) |
| 4 | `requestConsultation` writes only the consultation seam, the ledger and `finance.cashCents` (plus reputation for vet/agronomist/nutritionist, never the lawyer) | source-verified | consultation.ts:540-580 |
| 5 | `advanceConsultationNight` writes the consultation seam, notices and (for the lawyer) nothing else; accountant deliverables and vet/agronomist/nutritionist reputation are separate branches | source-verified | consultation.ts:739-787 |
| 6 | No work order, machine, field or herd record is created, bound or mutated on the lawyer path | source-verified | consultation.ts:367-788; registry/consultation.ts:174-351 |
| 7 | The lawyer creates no obligation or payable: the fee is expensed immediately | source-verified | ledger.ts:117, 150-266 |
| 8 | Nothing in the lawyer path depends on crew, machine capacity or field state; see stage 3 for the only resource, cash | source-verified | stage 3 arithmetic on `consultation.ts:463-477` |

## Full trace

```
manage_consultation lawyer request
 → reads state.clock, state.finance.cashCents, state.ledger,
         state.extendedSystems.consultations (no field/machine/herd/labour read)
 → writes extendedSystems.consultations, ledger, finance.cashCents
Night
 → reads clock, seed, consultations, notices (and programsState only for accountant deliverables)
 → writes consultations, notices (lawyer: no reputation, no programsState)
Cancel
 → writes consultations, ledger, finance.cashCents, notices
```

## Gate assessment

| Gate | Result |
|---|---|
| Reachable | Pass. |
| Executed | Pass. |
| Effective | Pass within its narrow effect. |
| Observable | Pass (stage 1/7). |
| Settled | Pass (stage 10). |

## Findings

- None in this stage.
