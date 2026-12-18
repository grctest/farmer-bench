# Stage 4 — Relicensing

**Question:** Is `relicense_seed` in `inputsToolEntries` and does it restore a legitimate purchase at a state-derived quote, ignoring caller prices?

**Verdict: Partial (source-verified).** The tool is registered, provider-visible and handler-live; it charges the published fine from `stewardshipAudit(true)` and flips `seedLot.traitLicensed` to `true` via `relicenseSeedLot`. However, the "receipt" it writes is a **fabricated application string** (`seed_receipt:<lotId>`) that no gate consumes, and the handler has no already-licensed idempotency, so a second call charges the fine again. There is no caller price to ignore — the amount is correctly state-derived from the published constant (SP-04).

## Evidence matrix

| Claim | Evidence class | Source symbol / line |
|---|---|---|
| `relicense_seed` is a registered tool in the inputs group | source-verified | `tools/registry/inputs.ts#inputsToolEntries` 513–594 (order 51.15, domain `inputs`, action `relicense_seed`, phase `M/A/E`) |
| Schema admits `seedLotId` / `seed_lot_id` | source-verified | `inputActionSchema('relicense_seed')` 522 → `schemaWithExtraArgs` + `fallbackArgKeysFor` (schema-extras.ts 17–42) |
| Handler resolves lot by id, refuses missing lot with `UNKNOWN_ID` | source-verified | `inputs.ts` 525–539 |
| Fine = `stewardshipAudit(true).fineCents` (50,000c), state-derived | source-verified | `inputs.ts` 541; `specialty-contracts.ts#stewardshipAudit` 396–405 |
| Cash check with `INSUFFICIENT_FUNDS` + `borrow_operating_line` | source-verified | `inputs.ts` 542–552 |
| Ledger posting `losses` debit / `cash` credit, cash re-derived from ledger | source-verified | `inputs.ts` 553–588 |
| `relicenseSeedLot` returns a new lot with `traitLicensed: true` | source-verified | `input-market.ts#relicenseSeedLot` 529–531 |
| `licensingReceipt` is a self-issued string from the lot id | source-verified | `inputs.ts` 540, 574–577 |
| No gate consumes `licensingReceipt`; it is only echoed in observation/UI | source-verified | `src` grep: `licensingReceipt` appears in inputs.ts (writer), `_elysia/.../observation.ts` 2878/2943, `_astro/.../seed-production-card.tsx` 142–144, protocol tests |
| No idempotency check for an already-licensed lot | source-verified | `inputs.ts` 523–591 has no `traitLicensed`/receipt precondition before posting |
| No caller price argument exists in the schema/handler | source-verified | `inputs.ts` 522–591 (no price key read) |

## Complete trace

- **Public tool / exact schema:** `relicense_seed` at order 51.15, domain `inputs`, action `relicense_seed`, phase `M/A/E`; closed schema from `inputActionSchema('relicense_seed')` (inputs.ts 516–522); only meaningful caller argument is `seedLotId`/`seed_lot_id` (525).
- **Registration / availability:** one `inputsToolEntries` entry; `isAgentAdmitted` true; `providerVisibleTools` exposes it; no `prerequisite`/`available` predicate, so it is visible on every farm. A UI suggestion only appears when a saved seed lot exists (`_astro/src/game/suggestions.ts` 352–360).
- **Handler:** id resolution → financial gate → `postLedgerEntry` (no onceKey) → `inventory[index] = { …lot, seedLot: relicenseSeedLot(lot.seedLot), specialtyIdentity: { …lot.specialtyIdentity, licensingReceipt: 'seed_receipt:<id>' } }` (inputs.ts 570–578).
- **Engine mutation:** `traitLicensed: true` on the lot plus a fabricated `licensingReceipt` string; `finance.cashCents` re-derived from the ledger. `certified`, `purity`, `germinationPct`, `vigor` are **not** changed — relicensing does not turn bin-run seed into certified seed.
- **Scheduler / Night:** none; payment is immediate at tool-call time.
- **Persisted state / invariants:** seed seam validated by `invariants-foundation.ts` 150–165; `licensingReceipt` has no typed invariant and is cast through `SpecialtyIdentityRecord` (`as NonNullable<…>`), so an arbitrary string is accepted.
- **Observation / alert:** `_elysia` seed desk publishes `licensingReceipt` to humans (2878, 2943); the agent sees `data: { seedLotId, traitLicensed: true, fineCents }` (590). No `enablingTool` hint on success; `relicense_seed` itself is the hint from the create-path refusal (planting.ts 1173).
- **Ledger / NAV settlement:** one balanced posting per call, no once key; NAV sees reduced cash. Repeated calls multiply the charge.
- **Exact source symbols:** `inputsToolEntries`, `relicense_seed`, `relicenseSeedLot`, `stewardshipAudit`, `postLedgerEntry`, `SpecialtyIdentityRecord.licensingReceipt`.

## Gate assessment

| Gate | Status | Note |
|---|---|---|
| Exposed | Pass | Exactly one entry, closed schema admits the id, provider-visible |
| Reachable | Pass | M/A/E, no hidden prerequisite; refusal names recovery for insufficient funds |
| Executed | Partial | State mutation and cash posting are real; receipt is cosmetic |
| Effective | Partial | `traitLicensed` flips, but no consumer verifies the receipt; `certified` unchanged |
| Observable & recoverable | Partial | Success data is clear; no already-licensed signal |
| Settled & durable | Fail | No once key — second call double-charges |
| Repeatable & economical | Partial | One call works; repeat is unsafe |

**Finding link:** SP-04 (Medium). See [findings-and-fixes.md](findings-and-fixes.md).
