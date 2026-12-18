# Stage 1: Program identity

Verdict: **Partial** · Evidence class: **source-verified**

Question: does `grazing_disaster` load with its own rate and pool, distinct from feed aid, and is a caller-supplied amount rejected?

## Evidence matrix

| Gate | Status | Evidence (current source) | Exact symbol |
|---|---|---|---|
| Exposed — exactly one program definition | Pass | One `grazing_disaster` entry in the disaster program table, with its own id, deadline 336, 45-day lag and `['pasture_records','loss_evidence']` | `src/farmbench/tools/registry/programs.ts#DISASTER_PROGRAMS.grazing_disaster` (`:109-121`) |
| Exposed — complete schema | Pass | `claim_disaster_aid` registered once via the shared entries array; `file_disaster_aid_documents` registered once in logistics | `src/farmbench/tools/registry.ts:181` (`...disasterAidToolEntries`); `src/farmbench/tools/registry/disaster-aid.ts#disasterAidToolEntries` (`:81`); `src/farmbench/tools/registry/logistics.ts:2167-2257` |
| Distinct rate | Pass | `grazing: 6_000` vs `feed: 12_000` cents/acre | `src/farmbench/engine/disaster-aid.ts#DISASTER_AID_RATES_CENTS` (`:23-28`) |
| Distinct pool | Pass | `grazing: 1_500_000` vs `feed: 3_000_000` cents; the definition reuses the constants rather than duplicating literals | `src/farmbench/engine/disaster-aid.ts#DISASTER_AID_POOLS_CENTS` (`:36-41`); `programs.ts:116-117` |
| Caller amount rejected | Pass | `claim_disaster_aid` exposes no amount/payment argument; the handler derives `paymentCents` from `acres × DISASTER_AID_RATES_CENTS[kind]` and pool/cap limits | `registry/disaster-aid.ts:91-187`, `:257-273`; `disaster-aid.ts#evaluateDisasterAid:517-524` |
| Kind is state-bound | **Fail** | `kind` comes straight from caller args and selects rate, pool and required documents; the filing carries no kind and no state record distinguishes grazing from feed | `registry/disaster-aid.ts:93-99`, `:154-159`; `registry/logistics.ts:2238-2245` |

## Complete trace

- **Public tool:** `apply_grant` with `programId=grazing_disaster` refuses and redirects to `claim_disaster_aid` (`programs.ts#apply_grant:545-560`), so there is exactly one live filing path for the program: `claim_disaster_aid` (`registry/disaster-aid.ts:85`).
- **Handler:** validates `kind ∈ DISASTER_AID_KINDS`, `eventId`, optional `fieldId`, `lossDay`, `acres`, `filedDocuments`; the clock owns `reportedDay` (`:93-113`). The caller's `lossDay`/`acres`/`filedDocuments` are echoed in `ignoredArgs` and the filing is authoritative (`:138-153`). **`kind` is not an ignored arg — it is trusted from the caller.**
- **Mutation:** posts a `receivables` debit / `gov_payments` credit at `decision.paymentCents` (`:257-273`), appends `applicationId = 'grazing_disaster'` and the dedupe marker to `programsState.applications`, decrements `funds['grazing_disaster']`, and appends one `grant_payment` scheduled item (`:277-308`).
- **Night caller:** `grantReceiptsNight` (`src/farmbench/engine/finance/transfers-night.ts:260-326`), invoked once in the composer at `src/farmbench/engine/finance-system.ts:174`.
- **Observation:** `get_disaster_aid_status` (`src/farmbench/tools/registry/quotes.ts#getDisasterAidStatus:912-945`) publishes pool remaining, required documents, acres cap and notice deadline; `get_programs` covers the program surface generally (`lat.md/information-programs.md#Final program readout`).
- **Ledger effect:** one receivable at claim, one cash receipt at the due day, once per scheduled item via `settlement:grant:<id>:<yearIndex>` (`transfers-night.ts:279-298`).
- **Economics:** `6,000c × verifiedAcres`, clamped by pool remaining and recovery headroom — both provisional constants (`disaster-aid.ts:22`, `:35`).

## Notes

- **Resolved since prior audit (historical → source-verified):** the earlier "duplicated rate/pool" caveat (GD-09) is gone. Both `DISASTER_PROGRAMS.grazing_disaster` and the claim handler read the single `DISASTER_AID_RATES_CENTS` / `DISASTER_AID_POOLS_CENTS` tables. Do not re-report GD-09 as open.
- **Open:** GD-H1. Distinct constants exist, but "distinct program" is not enforced: a caller can label any qualifying forage event `grazing` or `feed` and choose which rate/pool to draw from. Pasture evidence is not what makes the claim a grazing claim (see [stage 3](stage-3-evidence.md)).

Findings: GD-H1.
