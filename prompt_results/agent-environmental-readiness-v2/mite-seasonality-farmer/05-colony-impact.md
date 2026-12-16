# Stage 5 - Colony impact

## What works (source-verified)

- Above the 0.5 threshold, mite load debits colony health per tick and honey gain follows health; below it, health recovers +1.
- Mite level is an explicit term in winter loss (`0.25 * miteShare`) and in the apiary observation.
- Untreated mites raise population loss and winter risk, and a winter loss removes the colony (see the winter-survival audit).

## Gaps for an agent

- The health debit and the honey-gain consequence are not itemised in the colony readout (Low).
- Mite-driven winter loss is compounded with feed and queen terms but not shown as separate expected-loss contributions (Low).

## Verdict

**Functional**: uncontrolled mites weaken colonies, cut honey and raise winter loss.
