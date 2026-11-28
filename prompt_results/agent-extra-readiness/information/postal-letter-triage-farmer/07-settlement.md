# Stage 7 — Settlement

**Question:** do any letter-driven costs or benefits land in the ledger rather than only in text?

## What works

- The paid union consult charges a fee and sets a reply day through `src/farmbench/engine/consultation.ts#requestConsultation`, so routing a `union_notice` produces a real cash debit (via the direct call at `registry/letters.ts:49-59`). The forage test revalues an inventory lot, which feeds NAV at scoring. **[source-verified]**
- `lat.md/information-programs.md#Physical letters and light triage` promises no hidden truth from mail; `adviceObservation`-style redaction is preserved because letters publish bounded observations. **[source-verified]**

## What is broken / missing

- No ledger posting exists for the two no-op templates (F1) and no letter-driven cost appears for `supplier_flyer` (`requiredAction: 'none'`, correctly advisory). The published `dispatched: true` flag is the only "result" for those letters. **[source-verified]**
- No fixed-seed settlement diff was produced this run; the committed `docs/reference/scripted-year-baseline.json` is a scripted-driver artifact, not a letter-triage A/B. **[committed-artifact]**

## How to fix

- After the F1 fix, require that every `dispatched: true` envelope carry a non-empty `settlementEffect` ref (work order id, ledger entry id or lot id) so a verifier can reject a flag with no observable consequence.
