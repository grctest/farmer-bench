# Stage 6 — Certification gates

Does a missing certification block the channel through the dispatcher, citing
the enabling tool?

## Where the gate lives

- `sell_direct` resolves `channel.requires_certification`
  (`src/farmbench/tools/registry/market-channels.ts:598-614`) and checks
  `activeCertifications(...)` against `context.catalog.certifications`.
- On failure it returns `CERTIFICATION_REQUIRED` with `{ channel, required }`.
- `food_hub` is the gated direct channel: `requires_certification: "local_csa"`
  in `src/farmbench/catalog/data/markets/markets.json`.
- The enabling tool is `apply_certification`
  (`src/farmbench/tools/registry/certification.ts#certificationToolEntries`);
  the certification definition `local_csa` has 0 transition years, 12% premium,
  800¢/acre, `annual_record_requirement: 1`
  (`src/farmbench/catalog/data/certifications/certifications.json`).
- `get_market_channels` computes `gateSatisfied` from the same clock-derived
  `activeCertifications` list (`quotes.ts:341-351`).

## Runtime evidence (seed 1)

Probe `probe-direct-channels.seed1.ts` (`armCertGate`):

```json
{"label":"food_hub_before_cert","code":"CERTIFICATION_REQUIRED",
 "data":{"channel":"food_hub","required":"local_csa"}}
{"label":"apply_local_csa","code":"OK","data":{
 "applicationId":"CERT-0-90-1","certificationId":"local_csa","feeCents":32000,
 "transitionYears":0,"daysRemaining":0,"premiumPct":12,
 "annualRecordRequirement":1,"expectedRecords":1}}
{"label":"food_hub_gate_after_apply","gateSatisfied":true,
 "requires_certification":"local_csa","effectivePremiumPct":4}
{"label":"food_hub_sale_after_apply","code":"OK","data":{
 "priceCentsPerUnit":478,"basePriceCentsPerUnit":460,
 "certificationPremiumPct":0,
 "premiumWithheldReason":"No 12% certification premium paid: records incomplete for [CERT-0-90-1]; audit-suspended: [CERT-0-90-1]"}}
```

So the gate **does** block the channel before certification and opens it after
`apply_certification` (a real 32,000¢ fee for 40 acres). But the gate does not
cite the tool that clears it, and the readout says "gate satisfied" while the
sale withholds the certification premium pending records.

## What is broken or missing

### 1. `CERTIFICATION_REQUIRED` does not cite the enabling tool (MEDIUM)

The refusal payload is only `{ channel, required }` (`market-channels.ts:604-608`).
An agent must guess the tool (`apply_certification`) and the program id
(`local_csa`) is given but not the action. The prompt requires the dispatcher to
cite the enabling tool.

**Fix.** Add `enablingTool: 'apply_certification'` (and optionally
`requiredCertificationId: channel.requires_certification`) to the
`CERTIFICATION_REQUIRED` envelope at `market-channels.ts:604`.

### 2. `gateSatisfied` is true while the premium is withheld for missing records (MEDIUM)

`apply_certification` creates the application immediately with status `certified`
(local_csa has 0 transition years), so `activeCertifications` includes it and
`get_market_channels` publishes `gateSatisfied: true`. The sale then returns
`certificationPremiumPct: 0` because the annual record is missing (and the
certificate is reported `audit-suspended`).

**Fix.** In `get_market_channels` (`quotes.ts` around 341-352), compute
`gateSatisfied` from both `activeCertifications` and the same
`certificationRecordsComplete` check `resolveCertificationSale` uses, and
publish `recordsComplete`, `expectedRecords` and `premiumPayable` beside it so
the readout matches the sale outcome.

### 3. `log_certification_record` with a field reference is refused with no completed field work (correct, but the path is hard to discover)

Probe (`label log_cert_record_field`) returned
`VALIDATION_ERROR: "evidence must reference completed field/herd work on or
before the declared day"`. In this arm there was no completed work order. The
23-certification audit (`prompt_results/agent-sales-readiness-v2/23-certification-premium-farmer`)
documents that field-scoped records are unreachable because every work order
carries `dueDay: null` — that is the certification-lens owner, recorded here only
as a dependency: a crop-only direct farmer cannot complete `local_csa` records
through field work.

**Fix.** Fix the `certificationEvidenceCorroborated` dueDay comparison in
`src/farmbench/engine/certifications.ts` (owned by the 23 report) or expose a
direct-market record kind that accepts the sale itself as evidence.

## Evidence table

| Check | Evidence class | Result |
|---|---|---|
| Uncertified `food_hub` sale blocked through the dispatcher | `runtime-probed` (seed 1, `CERTIFICATION_REQUIRED`) | pass |
| `apply_certification local_csa` mutates state and charges a fee | `runtime-probed` (32,000¢, `CERT-0-90-1`) | pass |
| Gate opens after certification | `runtime-probed` (`gateSatisfied: true`, sale `OK`) | pass |
| Refusal envelope cites the enabling tool | `runtime-probed` (`data` has no `enablingTool`) | **fail** |
| `gateSatisfied` matches whether the premium is payable | `runtime-probed` (true vs premium withheld) | **fail** |
| Certification premium paid once records exist | `source-verified` (`certifications.ts#resolveCertificationSale`) | pass |

