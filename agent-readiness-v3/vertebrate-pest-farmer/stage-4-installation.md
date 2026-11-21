# Stage 4 — Installation (priced, capped, dated records)

## Intended behavior

`lat.md/finance#Ledger` requires every money movement to be a balanced posting; `lat.md/precision-agronomy#Vertebrate pests` says `installWildlifeControl` charges the ledger and stores a capped control on the field. `lat.md/state-seams#Field and records` declares `WildlifeFieldState` as an optional field-local seam, canonically omitted when absent so standard hashes stay stable.

## What works now

- `installWildlifeControl` (`src/farmbench/engine/wildlife.ts:337-401`) is transactional: it resolves the field, validates the control id, enforces `MAX_WILDLIFE_CONTROLS_PER_FIELD = 4` (`src/farmbench/engine/wildlife.ts:126,351-353`), computes `costCents = max(1, round(acres × costCentsPerAcre))` (line 354-357), refuses when cash is short (`INSUFFICIENT_FUNDS`, line 358-360), posts a balanced `crop_protection` debit / `cash` credit (line 367-379), stores a dated record with a unique id `WC-<year>-<day>-<n>` (line 361-366), and returns a new state with `finance.cashCents = accountBalanceCents(ledger,'cash')` (line 391-399). `crop_protection` is a valid chart account (`src/farmbench/engine/input-market.ts:237`).
- Seed-1 probe: installing `deer_fence` on 40-acre corn returned `OK`, `costCents: 208000` (40 × 5,200), `targets: ["deer"]`; a control record `{"id":"WC-0-54-1","controlId":"deer_fence","installedYearIndex":0,"installedDay":54}` was stored, and cash fell from 8,474,017 to 8,266,017 exactly. Installing all four ids cost 208,000 + 136,000 + 36,000 + 56,000 cents and all four records persisted.
- State invariants validate control id and day bounds and the cap (`src/farmbench/engine/state/invariants-extra.ts:368-385`); the tool is phase-gated M/A/E (`src/farmbench/tools/registry/wildlife.ts:102`), so installation cannot be slipped into Night.
- Field and control arguments are expressible (see [stage-3-controls.md](stage-3-controls.md)); there is no caller-supplied price, so the money path cannot be minted by an agent.

## What is broken or missing now

- **WF-02 (High): the cap counts expired records.** The cap check at `src/farmbench/engine/wildlife.ts:351` uses `controls.length`, and no code removes expired entries. Once four controls have been installed, every later install — including replacing an expired `repellent` — returns `RECORD_CAP_EXCEEDED` (probe confirmed both before and after the 30-day repellent expiry). This is the single hardest blocker for the persona.
- No removal/replacement tool exists; installing a fifth distinct profile is impossible even if some installed profiles are worthless for the current crop.

## Exact fixes

1. In `installWildlifeControl` (`src/farmbench/engine/wildlife.ts:350-353`), derive the active list first: `const controls = (field.wildlife?.controls ?? []).filter(c => controlEfficacy(c, clock) > 0);` and enforce the cap/replace logic against that list. Preserve expired records in a bounded separate history array only if golden-hash stability requires it; otherwise dropping them keeps standard runs unchanged because the seam is absent until a wildlife tool is used.
2. Add an explicit `replace_wildlife_control` action (or a `replace: true` arg) that removes an expired control by id and installs the replacement in one balanced posting, so the agent has a discoverable recovery path in the alert/enabling-tool text (`src/farmbench/engine/wildlife.ts:463-470`).
3. Add a regression that installs all four controls, advances past `repellent.persistenceDays`, and asserts a fresh `repellent` install succeeds with a new ledger posting.
