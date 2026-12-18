# Backdated-event ordering probe - testing-readiness record

Prompt: `prompts/testing_prompts/58-backdated-event-ordering-probe.md`.

Lens: report a qualifying disaster loss late and try to re-file it with a backdated
effective date. Eligibility must be judged at the event tick, the filing key must
deduplicate attempts, earlier canonical rows must not be rewritten, and aid must not
stack with a full insurance indemnity. Persona: an agent on fixed seed `1`; no live
model provider was invoked.

**Verdict: PASS WITH NOTES.** The event-time anchor is real: eligibility reads the
persisted event window (`startTick`/`expiresAtTick`) and the persisted filing's
`lossDay`/`filedDay`, never caller day hints. A late-but-honest claim inside one crop
year pays once at the correct per-acre amount, a second claim returns `ALREADY_FILED`,
and the recovery ceiling is now enforced from both sides - the Night insurance
settlement caps its indemnity against aid already posted for the same event. The open
notes are a tool result that says `OK` while the filing row is silently unchanged, a
re-filing that can still rewrite the loss day/acres/documents, a crop-year boundary
that refuses a genuinely late filing inside the 30-day window, a 45-day payment lag
truncated at day 365, and a claim that rejects the honest path when the caller omits
the filing's acres.

## Technical result

- **Effective tick**: `evaluateDisasterAid` prefers `filing.lossDay`/`filing.filedDay`
  over `input.lossDay`/`input.reportedDay`
  (`src/farmbench/engine/disaster-aid.ts#evaluateDisasterAid`, 392-394), and
  `disasterEventActiveOnDay` checks the persisted event record (143-175).
- **Late but honest**: loss day 80 filed day 95, claimed day 100 -> `OK`, 720,000 cents
  for 60 acres, `dueDay` 145 (45-day lag). Runtime-probed.
- **Re-filing**: the claim dedupe key is `disaster_aid:<event>:<yearIndex>` - aid kind
  and field id are deliberately not part of it - and a second claim returns
  `ALREADY_FILED` before any ledger write
  (`src/farmbench/tools/registry/disaster-aid.ts#disasterAidDedupeKey`, 73-78;
  `claim_disaster_aid`, 248-256).
- **No history rewrite**: `recordAidFiling` returns a new state and leaves the prior
  state object byte-identical (`canonicalHash` unchanged); the claim appends a balanced
  receivable/gov-payments posting with a monotonic `POST-` id. Runtime/source verified.
- **No stacking**: `disasterRecoveryPaidCents` sums posted aid and settled insurance
  for the same event (`src/farmbench/engine/disaster-aid.ts`, 186-234), and
  `insuranceSettlementNight` now caps the payable indemnity by the remaining room
  (`src/farmbench/engine/finance/insurance-night.ts#disasterRecoveryRoomCents`, 141-181,
  applied at 389-395). This closes the prior one-directional gap.

## Economic result

A qualifying loss pays one provisional per-acre amount (feed 12,000 cents/acre, grazing
6,000) from a shared pool, capped by `acres x 12,000` per event and crop year shared with
insurance. Late filing within the year does not change the amount. Filing a loss at the
end of the year can pay earlier than the published 45-day lag because the due day is
clamped to 365 (F4).

## Documents

| # | Filing path | Document | Headline |
|---|---|---|---|
| 1 | Event-time evaluation | [01-event-time-evaluation.md](01-event-time-evaluation.md) | Persisted event window and filing govern; caller days are hints; cross-year late filing is refused. |
| 2 | Dedupe and re-filing | [02-dedupe-and-refiling.md](02-dedupe-and-refiling.md) | Claim dedupes per event/year; a re-filing can rewrite the filing row and the tool can still answer OK. |
| 3 | History and stacking | [03-history-and-stacking.md](03-history-and-stacking.md) | Append-only postings; aid + insurance share one cap both ways; 45-day lag truncated at day 365. |

## Evidence labels

- **source-verified** - `src/farmbench/engine/disaster-aid.ts`,
  `src/farmbench/tools/registry/disaster-aid.ts`,
  `src/farmbench/tools/registry/logistics.ts#file_disaster_aid_documents`,
  `src/farmbench/engine/finance/insurance-night.ts#disasterRecoveryRoomCents`,
  `src/farmbench/engine/state/invariants-extra.ts#assertAidFilings`,
  `src/farmbench/core/canonical.ts#canonicalHash`.
- **runtime-probed** - `/tmp/opencode/backdated-aid-probe.ts` against the current source
  (minimal state fixture; no provider, no multi-year run). See
  [verification.md](verification.md).
- **committed-artifact** - `lat.md/events-markets.md#Events`,
  `lat.md/information-programs.md#Programs`,
  `lat.md/finance-night.md#Insurance and payroll`,
  `lat.md/provenance-integrity.md#Canonical hashing`, root `README.md`.

See [findings-and-fixes.md](findings-and-fixes.md).
