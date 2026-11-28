# Findings and fixes — repeat-claim farmer (re-audit 2026-11-28)

Severity-ranked Critical / High / Medium / Design. All fixes are prose proposals; nothing in the tree was changed. Every finding was re-verified against the current source this pass. **No prior finding has been fixed — all three remain open.**

## Medium — `assertLedgerBalanced` is not a duplicate-posting detector (OPEN)

**Evidence (source-verified):** `src/farmbench/engine/ledger.ts#assertLedgerBalanced:223-249` checks global `debits === credits` and per-posting entry balance. Adding a second balanced debit/credit pair leaves both conditions true. Prompt §4's claim that "a duplicate posting cannot balance" is false for the current source.

**Impact:** an auditor relying on this invariant as a double-credit guard would over-trust it; the real protection is the upstream claim marker in `tools/registry/insurance.ts#claim_prevented_planting`.

**Fix:** either add a content-addressed posting-id dedupe check to `assertLedgerBalanced` (reject repeated `posting.id`), or correct the documentation to say it detects imbalance only and point to `preventedPlantingClaimKey`/`claimKey` as the dedup authority. Add a test that replays an identical balanced posting.

## Design — claim state not confirmed in `buildObservation` (OPEN)

**Evidence (source-verified):** `src/farmbench/engine/observe.ts#buildObservation` was re-grepped this pass (file modified 2026-11-28 00:54); no `claim`/`insurance` match was found. `get_insurance_status` is the documented read surface, but its contents were not runtime-verified here.

**Impact:** prompt §4's claim that "the agent sees the claim was already filed" is unverified; however `ALREADY_FILED` from `claim_prevented_planting` is an agent-visible signal, so dedup remains enforceable by retry feedback.

**Fix:** confirm or add a `claimsFiledThisYear` field to `get_insurance_status` sourced from policy `claimYearIndex`/`claimId`, then update the doc to cite that symbol.

## Design — no documented exception for a late notice (OPEN)

**Evidence (source-verified):** `non-crop-insurance.ts#claimNoticeMet:103` and `disaster-aid.ts#evaluateDisasterAid` apply a strict 30-day window with no exception flag.

**Impact:** conservative rather than exploitable; recorded so the persona's "documented exception" expectation is explicitly addressed.

**Fix:** if excused late notices are a requirement, add a state-recorded exception marker (e.g. from an inspected event) and accept it in `claimNoticeMet`; otherwise document that no exception exists.

## Verified guards (not findings)

- `preventedPlantingClaimKey` wired in `tools/registry/insurance.ts` with `ALREADY_FILED` on both item id and funds marker.
- `CLAIM_NOTICE_DAYS = 30` and state-clock `reportedDay` prevent caller backdating.
- Appeal ignores all caller amount/date overrides (`insurance.ts`).
- Coinsurance factor and payout cap are state-derived (`non-crop-insurance.ts`).

## Now-fixed items

None. All three findings remain open against the current tree.
