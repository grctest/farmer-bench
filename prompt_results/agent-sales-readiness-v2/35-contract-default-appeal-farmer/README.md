# Prompt: The contract default and appeal farmer

Audit report for `prompts/sales-prompts/35-contract-default-appeal-farmer.md`, re-derived from the current tree and a fixed-seed `--seed 1` dispatcher probe on 2026-12-29.

## Verdict

**Implemented and verified (2026-12-31) — the default-and-appeal loop is reachable from the public tool surface.** A deferred-pay buyer whose recorded delivery standing falls below `BUYER_DEFAULT_SOLVENCY_STANDING` is stamped with `buyer_default:<contractId>` by deferred-pay settlement, takes the 50% haircut, is blacklisted, and can appeal through `appeal_contract_default`; the appeal outcome is deterministic from the buyer's own recorded default marker, restores the exact recorded reputation penalty, and works for list and score-band blacklists. Blacklisted signing returns the registered `BUYER_BLACKLISTED` code, the observation `contracts` slice survives the budget, and `get_market_standing` publishes the default markers and appeal readiness. Every finding F-01–F-11 is implemented and verified by targeted regression tests plus a fresh `--seed 1` probe (`run/probe-default-appeal.after.output.txt`); see [findings-and-fixes.md](findings-and-fixes.md#implementation-status).

### Original audit verdict (2026-12-29, kept as evidence) The settlement and appeal code is real when state is injected, but no live workflow ever writes the `buyer_default:<contractId>` marker that the whole mechanic keys on. In a full 365-day settlement walk the deferred-pay buyer simply pays in full: `defaults = 0`, no marker, no blacklist, no haircut.

What is real once a marker exists: the 50% haircut posts to the ledger (46,000c receivable → 23,000c cash), the buyer is blacklisted and its delivery standing drops 70 → 45, the counterparty reputation record moves 50 → 25, and `appeal_contract_default` can clear the blacklist and markers and restore standing/reputation — at a 25,000c fee and a seeded 50/50 grant draw.

The path an agent would actually walk is broken in three additional places: signing any contract while blacklisted returns an unregistered-code `HARNESS_ERROR`; the observation slice that carries `defaultMarkers` / `appealEvidenceReady` is pruned by the 900-char budget; and `recordDefaultReputation` writes under a key the standing reader never reads for the elevator channel.

## Evidence summary

| Check | Result |
|---|---|
| Source symbol anchors resolved | 7/7 prompt anchors present; 0 missing |
| Live-caller chain for every prompt-named helper | `settleDueCollections` / `recordDefaultReputation` / `appealEvidenceSatisfied` / `restoreDefaultReputation` traced; `buyerDefaultKey` has **zero writers** |
| `lat.md` anchors | 3/3 resolved |
| Fixed-seed `--seed 1` dispatcher probe | executed (`run/probe-default-appeal.ts`), exit 0 |
| Live deferred-pay cycle | delivers 46,000c, pays 46,000c, `defaults = 0`, no marker |
| 365-day settlement walk | `defaultsMax = 0`, `markersEver = 0`, `blacklistEver = 0` |
| Injected-marker default | 50% haircut (23,000c of 46,000c), blacklist, standing 70→45, reputation 50→25 |
| Appeal grant | clears blacklist + marker, standing 45→55, reputation 25→55, cash −25,000c |
| Appeal denial | keeps blacklist + marker, standing 45→40, cash −25,000c |
| Signing while blacklisted | `HARNESS_ERROR` (unregistered `BUYER_BLACKLISTED`) |
| Caller-supplied price | rejected (`VALIDATION_ERROR`), engine price used |

## Report contents

- [01-orientation.md](01-orientation.md)
- [02-collection.md](02-collection.md)
- [03-haircut-and-delay.md](03-haircut-and-delay.md)
- [04-blacklist.md](04-blacklist.md)
- [05-reputation.md](05-reputation.md)
- [06-appeal-gate.md](06-appeal-gate.md)
- [07-probe.md](07-probe.md)
- [08-settlement-and-evidence.md](08-settlement-and-evidence.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)

Probe artifacts: [run/probe-default-appeal.ts](run/probe-default-appeal.ts) and [run/probe-default-appeal.output.txt](run/probe-default-appeal.output.txt); post-fix re-run at [run/probe-default-appeal.after.output.txt](run/probe-default-appeal.after.output.txt).

## Evidence classes

- `runtime-probed` — observed in the fixed-seed `--seed 1` dispatcher probe.
- `source-verified` — resolved against the current `src/` tree with the live-caller chain checked.
- `documented` — stated in `lat.md` / `README.md`.

## Method

- Seed `1`, canonical opening. The deferred-pay contract is signed through `sign_marketing_contract`; delivery and payment settlement run through the same `settleDueForwardContracts` function the market tick calls (`src/farmbench/engine/market-system.ts:569`).
- Because no live writer exists for the default marker, the marker-dependent branch is exercised by injecting `buyerDefaultKey(contractId)` into `programsState.applications` — the same shape the unit tests use — and the report labels that state as injected.
- The 365-day walk steps only the contract settlement system (morning/afternoon/evening of every day), avoiding the cost of a full simulation while proving the marker never appears from any live path.
