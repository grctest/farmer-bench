# Silo-heating warm-wet-grain farmer — readiness audit

Narrow lens: warm wet grain self-heats in bins, with a lower threshold for
oilseed and a nightly bushel loss rather than a notice.

## Overall verdict: Partially functional -> Partially functional

The heating predicate is shared and live, the Night pass debits real bushels and
emits a matching notice, and the pre-sale readout publishes the flag. The gaps
are that the `silo_heating` event is only a proposal (never rolls), one helper
has no live caller, the Night predicate assumes a fixed 25 C while the readout
uses each lot's stamped temperature, and aeration does not feed back into the
predicate.

- Technical result: heating → bushel loss → value/grade aging works.
- Economic result: the fixed-seed warm-wet vs aerated counterfactual is **not
  re-probed**, so the profit claim is not verifiable here.

Enhancement pass: FB-SH-03 was invalidated (grain aeration lowers moisture and
does feed the predicate); FB-SH-01 was downgraded to Low; FB-SH-02's scope was
extended; one new Medium was added (wet-bin gate missing in the readout and
contagion predicates). Dispositions: 1 confirmed, 2 corrected, 1 invalidated,
1 new. Runtime was not re-probed.

## Stage index

| Stage | Document | Verdict |
| --- | --- | --- |
| 1 Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Partially functional |
| 2 Threshold | [stage-2-threshold.md](stage-2-threshold.md) | Functional |
| 3 Night loss | [stage-3-night-loss.md](stage-3-night-loss.md) | Functional |
| 4 Mitigation | [stage-4-mitigation.md](stage-4-mitigation.md) | Partially functional |
| 5 Profit | [stage-5-profit.md](stage-5-profit.md) | Not verifiable |

## Findings

See [findings-and-fixes.md](findings-and-fixes.md). Counts: Critical 0,
High 0, Medium 2, Low 2, plus 1 invalidated (original: Medium 3, Low 1).

## Evidence setup

Seed 42, current ruleset, opening scenario "standard diversified farm",
horizon 365 days. Runtime: **not re-probed**.
