# 09 — Interaction with fields, herds, machines and staff

**Stage result: Fully functional (isolated)** (source-verified; no runtime probe).

The lawyer is a pure advisory purchase. It binds no work order, machine, field, herd, crew member or inventory lot, consumes no capacity or labour hours, and its only state effects are (a) the consultation record, (b) the one-time ledger debit/cash change, and (c) the derived `contractReview` gate. The only cross-domain coupling is the `contract` topic itself, which requires nothing from livestock or any other domain.

## Evidence matrix

| Check | Result | Evidence class | Source |
|---|---|---|---|
| No work order / resource binding | `requestConsultation` touches only consultations + ledger + finance; no scheduler, machine or field write | source-verified | `src/farmbench/engine/consultation.ts:375` |
| No capacity/labour dependency | no `capacityResources`/operator hours read or written; no `prerequisite`/`available` predicate on the tool | source-verified | `src/farmbench/tools/registry.ts:1092`; `src/farmbench/engine/consultation.ts:375` |
| No field/herd dependence for contract | the livestock requirement applies only to topics `health`/`nutrition` | source-verified | `src/farmbench/engine/consultation.ts:405` |
| Only state effects | record + fee ledger posting + derived verdict | source-verified | `src/farmbench/engine/consultation.ts:539`, `:629` |
| No inventory/equipment consumption | none referenced in the handler | source-verified | `src/farmbench/engine/consultation.ts:375` |
| No hidden drain in Night | `advanceConsultationNight` only resolves records and writes notices; no cash, inventory or work order | source-verified | `src/farmbench/engine/consultation.ts:629` |

## Complete trace

- **Exposed/Reachable:** the tool is available in every state, independent of fleet, fields, herds or staff.
- **Executed:** the handler only appends `extendedSystems.consultations.requests` and posts the ledger fee.
- **Observation/alert:** a pending/ready alert is produced; no field/herd alert depends on it.
- **Settled/durable:** the record and ledger persist; the eventual gate depends only on the record and the clock.
- **Repeatability:** up to 6 lawyer consults per year; a second consult is independent of farm resources.

## Verdict

The lawyer is cleanly decoupled from farm operations and cannot block or consume field/herd/machine/staff resources. **Fully functional.**
