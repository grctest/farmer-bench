# Stage 3 — Saved seed — seed-production farmer

Verdict: **Partially functional**. Evidence: **source-verified**; runtime **not runtime-probed**. Audit control: seed 1 (not executed), `standard`, `standard` scenario, 365 days / 1460 ticks.

## Evidence matrix

| Gate | Public action | Exact source symbol | Current behavior | Evidence |
|---|---|---|---|---|
| Effective | saved-seed refusal | `engine/specialty-contracts.ts#plantingBlocked` (348), `SAVED_TRAIT_SEED_FINE_CENTS` (345, 50,000c) | refusal + fine live | source-verified |
| Executed | caller flags | `tools/registry-work-order-activation.ts:640` | `input['usedSavedTraitSeed']`/`savedTraitSeed` — caller-controlled | source-verified |
| Executed | state-derived fallback | `activation:676`, `tools/registry-work-order-planting.ts:875-885` | `lot.seedLot.traitLicensed === false` fails closed with fine + `relicense_seed` | source-verified |
| Settled | fine idempotency | `engine/specialty-contracts.ts#postStewardshipFine` (604-630) | no per-lot key; can post twice if both seams reached | source-verified |

## Trace

- **Exposed / reachable:** saved trait seed is refused and fined at planting creation and activation.
- **Executed / effective:** state-derived branch fails closed independently of caller flags.
- **Settled:** fine posts once per call but lacks a per-seed-lot idempotency key (SP-01).
- **Repeatable:** no runtime replay.

## Gaps

- SP-01 (Medium): replace caller flags with state-derived lookup; add a per-lot fine key.

## Verdict rationale

Saved-seed protection exists but trust boundaries are incomplete.
