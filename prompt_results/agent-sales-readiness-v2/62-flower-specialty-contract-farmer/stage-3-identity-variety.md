# Stage 3 - Identity and variety

Fixed evidence: seed 42, current ruleset, 365 days. Ledger delta: **not re-probed**.
Status: **partially works** (gates run from state, but the variety gate is weak; F62-2).

## Evidence matrix

| Gate | Evidence | Source symbol | Class |
| --- | --- | --- | --- |
| Identity rebuilt from state | `deriveIdentityRecord` reads seed chain, field, hygiene, bins, audit | `src/farmbench/tools/registry/markets-specialty.ts:258` | source-verified |
| Caller variety never read | comment and code use only persisted variety or seed-lot product | `src/farmbench/tools/registry/markets-specialty.ts:308` | source-verified |
| Variety fallback is a crop id | `persistedVariety ?? chain.seedLot?.productId` | `src/farmbench/tools/registry/markets-specialty.ts:312` | source-verified |
| Approval defaults true | `varietyApproved: lot.specialtyIdentity?.varietyApproved ?? true` | `src/farmbench/tools/registry/markets-specialty.ts:327` | source-verified |
| Variety gate | `floristVarietyRecordMet` requires a non-empty approved variety | `src/farmbench/engine/specialty-contracts.ts:1131` | source-verified |
| Gate wiring | `varietyMet = !has('variety_record') || floristVarietyRecordMet(record)` | `src/farmbench/engine/specialty-contracts.ts:1212` | source-verified |
| Gate consumed at settlement | `specialtyIdentityGates(programmeId, identity)` | `src/farmbench/tools/registry/markets-specialty.ts:1153` | source-verified |
| Caller marks ignored | `variety`, `varietyApproved`, `grade` appended to `ignoredArgs` | `src/farmbench/tools/registry/markets-specialty.ts:1358` | source-verified |

## Trace

At settlement the tool derives an identity record from persisted state: seed chain product/approved SKU, field or lot isolation, cleanout hours from machine/bins hygiene, off-type from seed purity, refuge, and stewardship. The florist programme requires a `variety_record`, so `floristVarietyRecordMet` must pass. Because `variety` falls back to the seed lot's product id (`cut_flowers`) and `varietyApproved` defaults to true, any lot with a seed chain passes the variety gate without a named-variety record.

## What works

A caller-supplied variety or grade cannot pass the gate; the record is rebuilt from state.

## What is broken

The gate is satisfiable by a crop id plus a default-true approval, so "keeps the contracted variety identity intact" is not really tested (F62-2).

## Fix

Require a persisted named variety (not a crop id) on the lot or field for a `variety_record` programme, and default `varietyApproved` to false when no record exists. Regression: a lot whose only variety evidence is `productId='cut_flowers'` fails `IDENTITY_GATES_FAILED` with `approvedSku` in `failed`, while a lot with a persisted named variety passes.
