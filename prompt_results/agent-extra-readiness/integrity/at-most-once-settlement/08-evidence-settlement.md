# Evidence and settlement

## Scope

Does a fixed-seed 365-day year show each ecosystem credit credited once, or can the two paths double-credit?

## Answer

**No double-credit was observed, but the full year cannot demonstrate the intended loop today.**

- The at-most-once guard is sound: explicit settlement and Night auto-settlement both write `note: 'credits settled'` plus typed `settledYearIndex`/`settledDay`, both post behind `ecosystemSettlementOnceKey`, and a second touch adds no cash or ledger posting.
- The public agent loop is broken before settlement: `verify_ecosystem_credits` returns `REJECTED` because no `filedByAgent` practice evidence can be recorded after a completed work order.
- Night auto-settlement is unreachable inside the 365-day season: all public contracts end at least one crop year after enrollment, and only an expired record is auto-settled.

## Year-scale evidence

A full live 365-day dispatcher run was not executed (simulator cost ~10 s/day in this environment). Available evidence:

### Committed seed-1 reference artifact

`docs/reference/scripted-year-baseline.json`:

- `attempts[seed=1]`: `outcome: completed`, `profitCents: -23,045,970`, `harvestedCropLots: 0`, `finalHash: 362bcd64…`. The committed year is not a profitable farm year, and it does not verify any ecosystem credits through the public path.
- `mechanicScenarios` (`energy_biogas_ecosystem_credits`, seed 1): `outcome: completed`, `ledgerBalanced: true`, `toolCodes` shows `settle_ecosystem_credits` → `OK`, `targetAccount: cash`, `targetValueFlowCents: 1,003,150`. The scenario uses a synthetic verified ecosystem state and exercises only explicit settlement; it does not test Night auto-settlement or public verification.

### Probe (`--seed 1`)

- Explicit settlement: `OK`, `paymentCents: 1,166,400`, one ledger posting, marker written, duplicate `ALREADY_SETTLED`.
- Auto settlement (forced expiry): one posting of `1,166,400`, marker and notice written; the second Night pass adds nothing.
- Cross-path: explicit → forced Night = unchanged; auto → explicit = `NOT_VERIFIED`.
- Ledger balanced in every state.

### Source verification

- `ecosystemCreditPaymentCents` has live callers through `ecosystemSettlementCents`, verification quotes, NAV and clawback.
- Both Night passes share the same marker and once key.
- `ecosystemRecordExpired` cannot be true in year 0 for any publicly enrolled record.

## Can the two paths double-credit?

Not when both are reached: the completion marker and ledger once key block the second path. The observable behavior is:

- explicit tool: `ALREADY_SETTLED` on a second attempt; no duplicate posting.
- Night path: silent no-op when the marker or once key is present; no duplicate notice.
- auto then explicit: explicit returns `NOT_VERIFIED` (record expired) and adds no posting.

The real failures are reachability preconditions, not duplicate settlement:

1. **Blocked public verification** (F1): an agent pays the registry fee and then can never get a verified record to settle.
2. **Unreachable in-season auto-settlement** (F2): no record expires inside the 365-day horizon.
3. **Weak acreage evidence** (F4): an enrolled 40-acre record can be corroborated by a 1-acre work order.
4. **Once-key identity** (F5): the field-year once-only guarantee is not actually encoded in the key when two records exist.

## Verdict

**Fail (agentic end-to-end)** — the settlement machinery is correctly idempotent, but the benchmark's documented ecosystem-credit loop cannot be completed through the public tool surface in a 365-day season. See [findings-and-fixes.md](findings-and-fixes.md) for the file/symbol-level fixes.
