# 04 Installation

## Scope

Does `install_wildlife_control` accept control and field aliases, enforce the cash and payback gates before spending, prune expired controls, respect record caps and duplicate rules, mint unique ids, and persist a dated expiry?

## Stage verdict

**Partially functional (source-verified)** — the handler validates the profile, gates payback and cash before any ledger write, prunes expired controls, refuses duplicates, writes a dated record and posts a balanced ledger entry. Defects: the advertised `advisory_only` / `enforce_payback` arguments are no-ops in practice (VP-62-1), the record cap is unreachable (VP-62-7), ids can be reissued after pruning (VP-62-6), and the response `controlId` is the record id (VP-62-5).

## Gate summary

| Gate | Result | Basis |
|---|---|---|
| Exposed | Pass | `wildlifeToolEntries` order 91.2, domain `field_work`, phase `M/A/E`; provider schema built by `schemaWithExtraArgs` (400 props), `additionalProperties: false`, no `required`; dispatch schema admits `fieldId`/`controlId`. |
| Reachable | Pass | Unconditional availability; cash and payback gates return specific codes with no mutation. |
| Executed | Pass | Dispatcher → handler → `installWildlifeControl` → ledger; synchronous. |
| Effective | Pass | Persists `WildlifeControlRecord` on the field; `controlEfficacy` / `wildlifeDamageRemainingForSpecies` consume it immediately. |
| Observable and recoverable | Pass with friction | Rejections are specific and non-destructive (`UNKNOWN_PRODUCT`, `DUPLICATE_CONTROL`, `BELOW_ECONOMIC_THRESHOLD`, `INSUFFICIENT_FUNDS`, `RECORD_CAP_EXCEEDED`); the research override advertised in the schema cannot be reached (VP-62-1); response `controlId` is the record id (VP-62-5). |
| Settled and durable | Pass | Balanced `crop_protection`/`cash` posting; `finance.cashCents` = ledger cash; record persists across ticks and the year boundary. |
| Repeatable and economical | Source-only | Duplicate active controls refused; expired controls pruned then re-installable; no fixed-seed run executed. |

## Evidence matrix

| Element | Public tool / action & schema | Registration / availability predicate | Handler | Engine mutation | Scheduler / Night caller | Persisted state & invariants | Observation / alert | Ledger / NAV | Source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|---|
| `install_wildlife_control` action | `install_wildlife_control` — provider schema `additionalProperties: false`, no `required`, canonical keys incl. `field_id`, `control_id`, `advisory_only`, `enforce_payback`, `dry_run`; dispatch schema also admits `fieldId`, `controlId`, `advisoryOnly`, `enforcePayback` | `wildlifeToolEntries` order 91.2, domain `field_work`, phase `M/A/E`, unconditional `available` | `wildlifeToolEntries` handler | `installWildlifeControl` writes `field.wildlife.controls[]` and posts `postLedgerEntry` | none — read by agronomy tick; no Night writer | `WildlifeControlRecord { id, controlId, installedYearIndex, installedDay }`; `assertCropAnimalCareState` bounds day `1..365` and caps 4 (`invariants-extra.ts` ~618) | install result exposes cost, targets, `economicPayback`, losses/benefits, `controlCatalogue`; status shows decay | `crop_protection` expense debit, `cash` credit; NAV = cash drop | `src/farmbench/tools/registry/wildlife.ts#wildlifeToolEntries`, `src/farmbench/engine/wildlife.ts#installWildlifeControl` | source-verified |
| Profile validation | `install_wildlife_control` | as above | handler + engine | none on rejection | — | none | `UNKNOWN_PRODUCT` | none | `src/farmbench/engine/wildlife.ts#isWildlifeControlId` | source-verified |
| Expired-control prune | `install_wildlife_control` | as above | engine | filters `controlEfficacy > 0` before cap/append | — | only live controls retained | status reports `expired` separately | none | `src/farmbench/engine/wildlife.ts#installWildlifeControl`, `#controlEfficacy` | source-verified |
| Duplicate refusal | `install_wildlife_control` | as above | engine | none on rejection | — | live controls checked by `controlId` | `DUPLICATE_CONTROL` | none | `src/farmbench/engine/wildlife.ts#installWildlifeControl` | source-verified |
| Record cap | `install_wildlife_control` | as above | engine | `RECORD_CAP_EXCEEDED` at 4 live controls | — | invariant also caps 4 | specific code | none | `src/farmbench/engine/wildlife.ts#MAX_WILDLIFE_CONTROLS_PER_FIELD` | source-verified (guard unreachable, VP-62-7) |
| Payback gate | `install_wildlife_control` | as above | engine | returns `BELOW_ECONOMIC_THRESHOLD` before cash moves | — | none | code only, with no threshold breakdown in the rejection `data` | no ledger write | `src/farmbench/engine/wildlife.ts#installWildlifeControl`, `#wildlifeTreatmentDecision` | source-verified |
| Advisory override | `install_wildlife_control` `advisory_only` | provider schema declares `advisory_only` (boolean); dispatch declares `advisory_only` and `advisoryOnly` | handler reads only `input['advisoryOnly']` | **no effect via advertised spelling** | — | none | not echoed in `ignoredArgs` | none | `src/farmbench/tools/registry/wildlife.ts#wildlifeToolEntries`, `src/farmbench/tools/registry-types.ts#normalizeToolArgKeys` | source-verified |
| Cash gate | `install_wildlife_control` | as above | engine | `INSUFFICIENT_FUNDS` | — | none | code only | no ledger write | `src/farmbench/engine/wildlife.ts#installWildlifeControl` | source-verified |
| Ledger posting | `install_wildlife_control` | as above | engine | `postLedgerEntry` then `finance.cashCents = accountBalanceCents(ledger,'cash')` | — | ledger journal (`POST-*`) | `costCents` | `crop_protection` debit / `cash` credit; balanced | `src/farmbench/engine/ledger.ts#postLedgerEntry` | source-verified |
| Unique id and dated expiry | `install_wildlife_control` | as above | engine | `uniquePrefixedId('WC', taken)`; stamps `installedYearIndex`/`installedDay` | — | id + date persisted; expiry derived by `controlEfficacy` | status `elapsedDays`, `daysRemaining`, `expired` | none | `src/farmbench/core/ids.ts#uniquePrefixedId`, `#wildlifeControlStatus` | source-verified |

## Trace

1. Handler reads `fieldId`/`field_id` and `controlId`/`control_id`; an unknown profile returns `UNKNOWN_PRODUCT` with the original state.
2. `installWildlifeControl` re-resolves the field and profile, filters out expired controls (`controlEfficacy(control, clock) > 0`), refuses a live duplicate, checks the cap, computes `costCents = max(1, round(field.acres × costCentsPerAcre))`, and checks cash.
3. The payback gate uses `freshWildlifeObservation(field, clock)?.values` if fresh, otherwise (when the seam already exists) the hidden `wildlifePressure(seed, clock, field)`. With no seam and no observation both are absent, so the gate refuses (`BELOW_ECONOMIC_THRESHOLD`) on any unscouted field. If `requireEconomicPayback` is true and `decision.treat` is false, the engine returns before any ledger write.
4. On acceptance: id `WC-###`, dated record appended to the pruned list, balanced ledger posting (`crop_protection` expense debit, `cash` credit), `finance.cashCents` re-derived, observations preserved.
5. `options.requireEconomicPayback` is `input['advisoryOnly'] !== true`. Because `normalizeToolArgKeys` does not mirror booleans, the provider-visible `advisory_only: true` leaves `input['advisoryOnly']` undefined, so the gate stays enforced; the call succeeds only when the field genuinely passes. The documented research path is therefore unreachable through the advertised schema (VP-62-1).
6. `enforce_payback` is never read anywhere in `installed_wildlife_control`; it is accepted by dispatch and dropped without echo (VP-62-1).
7. Success `data` contains `controlId: control.id` (`WC-###`) from the engine, overwriting the requested profile id in the response (VP-62-5).
8. `uniquePrefixedId('WC', taken)` scans only live controls across fields; after pruning, an older suffix can be minted again (VP-62-6).

## Findings linked

- M-62-1 (Medium): installation on an unscouted field via an advisory bypass, or scouting alone, activates hidden damage.
- VP-62-1 (Medium): `advisory_only`/`enforce_payback` are not honoured.
- VP-62-5 (Low): response `controlId` vocabulary.
- VP-62-6 (Low): id recycling after pruning.
- VP-62-7 (Low): unreachable control cap.

## Status

- Evidence class: `source-verified`; no runtime probe.
- Outcome: installation works and is safe; the advertised research override does not.

## Implementation update (2026-12-31)

VP-62-1, VP-62-3, VP-62-5, VP-62-6 and VP-62-7 are implemented and verified. `install_wildlife_control` reads `advisoryOnly`/`advisory_only` and `enforcePayback`/`enforce_payback` through `booleanArgAny`, echoes the effective flags and the crop value basis, returns the requested profile id as `controlId` with the record id as `recordId`, prices payback from the catalog crop value, mints `WC-###` above the persisted `wildlifeControlSequence` high-water mark, and relies on duplicate refusal plus the four-profile catalogue as the live cap (the unreachable `RECORD_CAP_EXCEEDED` branch is removed; the invariant still bounds corrupt state). Regression: `bun test tests/unit/agent-readiness-v6-vertebrate-pest-farmer.test.ts` (`VP-62-1`, `VP-62-3`, `VP-62-5`, `VP-62-6`, `VP-62-7`) passes.
