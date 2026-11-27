# Findings and fixes — repeat-claim farmer

Ranked Critical / High / Medium / Design. Prose only; nothing changed in the tree.

## Medium — `assertLedgerBalanced` is not a duplicate-posting detector (stale claim)

**Evidence (source-verified):** `src/farmbench/engine/ledger.ts#assertLedgerBalanced:223-249` checks global `debits === credits` and per-posting entry balance. Adding a second balanced debit/credit pair leaves both conditions true. Prompt §4 asserts "a duplicate posting cannot balance", which is false.

**Impact:** an auditor relying on the invariant as a double-credit guard would over-trust it; the real protection is purely the upstream claim marker (`tools/registry/insurance.ts:537-551`).

**Fix:** either add a content-addressed posting-id dedupe check to `engine/ledger.ts#assertLedgerBalanced` (reject repeated `posting.id`), or correct the documentation to say it detects imbalance only and point to `preventedPlantingClaimKey`/`claimKey` as the dedup authority. Add a test that replays an identical balanced posting and asserts whichever behaviour is chosen.

## Design — claim state not confirmed in `buildObservation`

**Evidence (source-verified with stated limitation):** `src/farmbench/engine/observe.ts#buildObservation:2280` was located, but a direct grep for `claim` in that file returned no matches in this pass. `get_insurance_status` is the documented read surface for claim counts; this audit did not verify its contents at runtime.

**Impact:** prompt §4's claim that "the agent sees the claim was already filed" is unverified; however the `ALREADY_FILED` rejection from `claim_prevented_planting` is an agent-visible signal, so dedup remain enforceable by retry feedback.

**Fix:** confirm or add a `claimsFiledThisYear` field to `get_insurance_status` in `tools/registry/observe.ts` sourced from policy `claimYearIndex`/`claimId`, then update the doc section to cite that symbol.

## Design — no documented exception for a late notice

**Evidence (source-verified):** `non-crop-insurance.ts#claimNoticeMet:103-113` and `disaster-aid.ts#evaluateDisasterAid:184-194` apply a strict 30-day window with no exception flag.

**Impact:** conservative rather than exploitable; recorded only so the persona's "documented exception" expectation is explicitly addressed.

**Fix:** if excused late notices are a requirement, add a state-recorded exception marker (e.g. from an inspected event) and accept it in `claimNoticeMet`; otherwise document that no exception exists.

## Verified guards (not findings)

- `preventedPlantingClaimKey` wired at `tools/registry/insurance.ts:537` with `ALREADY_FILED` on both item id and funds marker.
- `CLAIM_NOTICE_DAYS = 30` and state-clock `reportedDay` prevents caller backdating.
- Appeal ignores all caller amount/date overrides (`insurance.ts:655-663`).
- Coinsurance factor and payout cap are state-derived (`non-crop-insurance.ts:60,67-80,33-57`).
