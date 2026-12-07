# Stage 4 — Rinsate

Compare legal paid disposal with illegal seeded detection/fine, bounded records,
unique IDs, ledger posting, and recovery.

## Tools

- `manage_sprayer action=rinsate` (`M/A/E`) → `src/farmbench/engine/sprayer-hygiene.ts#disposeRinsate`

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Exposed | `rinsate` handled in `manage_sprayer` (`registry/sprayer-hygiene.ts:86-116`) | source-verified |
| Reachable | requires a registered machine | source-verified |
| Executed | `disposeRinsate` validates machine, idempotency, cap, cash | source-verified |
| Effective | Legal clears that machine's residue; illegal leaves it; detection rolls a fine | source-verified |
| Observable | Record persisted; `status.rinsateRecords` counts | source-verified |
| Settled/durable | Posts 1500c (plus 25000c fine) once per machine/day via unique id | source-verified |
| Repeatable | Replay same machine/day returns `ALREADY_CONTAINED`; cap 24 records | source-verified |

## Trace

- **Default legal:** registry computes `legal = input['legal'] !== false`
  (`registry/sprayer-hygiene.ts:88`) so omitting `legal` disposes legally. Alias handling
  matches the exported schema (no `illegal` alias).
- **Detection:** `detected = !legal && bernoulli(0.25, seed, 'spray.hygiene', day, 'rinsate', 0)`
  (`sprayer-hygiene.ts:721-730`); fine 25000c.
- **Cash gate:** returns `INSUFFICIENT_FUNDS` when cash < cost + fine (`:733-735`).
- **ID:** `RINSE-${yearIndex}-${day}-${machineId}` (`:562-567`) — unique per machine/day.
- **Residue:** legal disposal maps `withoutMachineResidue` over only the named machine
  (`:750-756`); illegal keeps residue.
- **Ledger:** `pay` posts a balanced `crop_protection` debit / `cash` credit.

## Assessment

**Functional (source).** The legal/illegal split, seeded detection, unique IDs, bounded
records, cash gate and ledger posting are all present and consistent with the schema.
Residual note: illegal disposal with insufficient funds is refused outright rather than
booking the disposal and leaving the fine outstanding; this is a design choice, not a
defect.
