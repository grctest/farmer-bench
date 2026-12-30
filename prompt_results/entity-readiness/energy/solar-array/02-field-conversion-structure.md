# 02 — Field conversion and structure

## Scope

Verify `convertFieldToEnergy` refuses a field with a live `cropStand` or another
`energyUse`, refuses occupied fields, posts the capital and the
`DIVERSIFIED_DECOMMISSION_SHARE = 0.1` liability, and creates a structure with
the `energyUse` seam. Check the conversion is idempotent and a failed conversion
posts nothing.

## Public surface

| Tool / action | Domain | Phase | Schema | Registration | Availability |
|---|---|---|---|---|---|
| `convert_field_to_energy` | markets | M/A/E | hand-written closed schema (`additionalProperties:false`): `technology` (enum `solar|wind`, required), `fieldId` \| `field_id` (required, `anyOf`), `acres` (number), `dry_run` (boolean) | `diversification.ts:218` (order 131) | no `available` predicate |

## Complete trace

| Link | Symbol / location | Evidence |
|---|---|---|
| Handler | `convert_field_to_energy` handler → `isEnergyTechnology` guard → `convertFieldToEnergy(...)` (`diversification.ts:270`–`:285`) | source-verified |
| Engine mutation | `convertFieldToEnergy` (`diversified-enterprises.ts:823`) | source-verified |
| Refuses live crop | `if (field.cropStand !== undefined) return { code:'FIELD_HAS_CROP', data:{ enablingTool:'terminate_crop' } }` (`:836`) | source-verified |
| Refuses converted | `if (field.energyUse !== undefined) return { code:'ALREADY_CONVERTED' }` (`:842`) | source-verified |
| Refuses occupied | `enterpriseUse`, `perennialBlock`, `protectedStructure`, `pastureAcres>0`, live `intercrop`, aquaculture pond → `FIELD_OCCUPIED` (`:845`–`:864`) | source-verified |
| Cap | `current.energySites.length >= MAX_ENERGY_SITES` → `RECORD_CAP_EXCEEDED` (`:870`) | source-verified |
| Cash gate | `state.finance.cashCents < capitalCents` → `INSUFFICIENT_FUNDS` with `requiredCents`, `cashCents`, `maxLineCents`, `minStageAcres`, `enablingTool:'borrow_operating_line'` (`:879`–`:894`) | source-verified |
| Replay once keys | `hasLedgerOnceKey(decommissionBookingOnceKey(site))` or `energy-capital:<lifecycle>` → `ALREADY_CONVERTED` before any post (`:913`–`:922`) | source-verified |
| Capital post | debit `equipment`, credit `cash`, once key `energy-capital:<lifecycle>` (`:925`–`:935`) | source-verified |
| Decommission post | debit `losses`, credit `accounts_payable` = `round(capital × 0.1)` (`:936`–`:948`) | source-verified |
| Persisted seams | field `energyUse = { technology, installedYearIndex, installedDay }` (`:952`); structure `{ id: site.id, capacity, capacityUnit:'acres', condition:100, resaleValueCents: round(capital × 0.6) }` (`:960`–`:970`); `energySites` append (`:976`) | source-verified |
| Failure is non-destructive | every rejection returns the original `state` reference before the first ledger post (`:836`–`:922`) | source-verified |
| Invariant | `assertDiversifiedState` (`invariants-extra.ts:292`) + field `energyUse` backstop | source-verified |
| Observation | `buildObservation` `diversified.energySiteFieldIds` (`observe.ts:6380`); `get_enterprise_status.energySiteStatus[]` | source-verified |
| Ledger / NAV | capital + liability posted in one conversion; structure resale 60% capital reaches structures NAV (stage 07) | source-verified |
| Scheduler / Night | none required; conversion is synchronous | source-verified |

## Edge cases and findings

- **Staged conversion** (`acres < field.acres`): the full field still receives
  `energyUse`, so the un-converted remainder loses cropping. Reported as
  `staged: true` (`:997`). **SO-03** (Medium).
- **Same-day retire → reconvert**: `nextDiversifiedAssetId` re-issues
  `ENERGY-<year>-1` after `retireDiversifiedEnterprise` empties the list, and the
  lifecycle once key (`id:year-day:capital`) collides with the retired posting,
  so the fresh conversion is refused `ALREADY_CONVERTED`. **SO-04** (Medium).
- `energyConversionQuote` does not flag occupied fields, so the observation
  `energyQuotes` slice can show `affordable: true` for a field that will be
  refused. **SO-07** (Low).

## Evidence matrix

| Claim | Evidence class | Source |
|---|---|---|
| Live crop / converted / occupied fields are refused with specific codes | source-verified | `diversified-enterprises.ts:836-864` |
| Capital and 10% decommission liability are posted once under once keys | source-verified | `diversified-enterprises.ts:892-948` |
| A structure with the `energyUse` seam is created; field stops cropping | source-verified | `diversified-enterprises.ts:950-980` |
| Rejection is non-destructive and posts nothing | source-verified | early returns before `postLedgerEntry` |
| Idempotent replay is refused | source-verified | once-key check at `:913-922` plus field `energyUse` check |
| Staging blocks the whole field | source-verified | `:952` (single field-level `energyUse`) |
| Same-day retire/reconvert collides on once key | source-verified | `:550-570`, `:1640-1800` |

## Outcome

- Evidence class: `source-verified` only
- Runtime probe: not performed
- Outcome: **core conversion implemented**; two Medium and one Low open
  findings (SO-03, SO-04, SO-07)
