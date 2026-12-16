import { expect, sharedChecks, startFarm, test } from '../../../support/fixtures.ts';
import { openOffice } from '../../../support/flows.ts';
import { loadPrompt } from '../../../support/prompts.ts';
import { axeClean, noEngineIds, noOverflow360 } from '../../../support/probes.ts';
import type { Locator, Page } from '@playwright/test';

/**
 * Errata rerun and retention - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Integrity desk's Errata and retention
 * card, the run report's Provenance section, and the release panel's freshness
 * entry.
 *
 * Analysis (Not supported): the errata register, drift detection and
 * replacement-only retention live in the validity and season authorities, but
 * no dashboard route projects them; a player sees only raw provenance hashes on
 * the run report and a raw failure class in the runs table.
 *
 * Results (prompt_results/agent-extra-readiness/validity/errata-rerun-and-retention):
 * conditional pass; the rule-change rerun gate blocks in the release workflow
 * and replacement-only retention is enforced at report write, but publish and
 * the report accept stale evidence; findings 2 medium, 2 low, 1 info.
 */
const prompt = loadPrompt('extra-prompts/validity/16-errata-rerun-and-retention-farmer.md');

/** The farm office with the Integrity desk open. */
async function integrityDesk(page: Page): Promise<Locator> {
  await openOffice(page, 'Integrity');
  return page.getByRole('dialog', { name: 'Farm office' });
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A changed `rulesHash` or `scoringHash` marks evidence stale and requires a rerun.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await integrityDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Boundary verdicts' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no Errata and retention card exists - none of the Boundaries, Records, Money or Lens tabs reads an archive era or an attempt outcome, and no dashboard route projects the season archive; M-1 (Medium): requiresRerunForRuleChange has one production caller (the release wrapper), not publish or writeSeasonReport; M-2 (Medium): the errata register\'s requiresRerun is advisory-only; L-2 (Low): detectAdapterDrift is reachable only through the never-collected V12',
    );
    const freshness = office.getByRole('region', { name: 'Freshness card' });
    await expect(freshness).toBeVisible();
    await expect(freshness.getByText(/rules/i)).toBeVisible();
    await expect(freshness.getByText(/scoring/i)).toBeVisible();
    await expect(freshness.getByText(/stale|rerun required/i)).toBeVisible();
  });

  test('A `provider_failure` attempt cannot be replaced; a `harness_error` attempt can, with its original seed and evidence retained.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await integrityDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Boundary verdicts' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no retention list is served - nothing shows that only harness errors are replaceable, the retained seed, or the replacement chain; the guard is enforced silently in the season manager; I-1 (Info): replacement-only retention works end-to-end (replaceHarnessFailedAttempt rejects non-harness errors and preserves the original seed and record); L-1 (Low): assertReplacementChain passes season equality as sameSeed',
    );
    const retention = office.getByRole('region', { name: 'Retention list' });
    await expect(retention).toBeVisible();
    await expect(retention.getByText(/harness error/i).first()).toBeVisible();
    await expect(retention.getByText(/provider failure/i).first()).toBeVisible();
    await expect(retention.getByText(/original seed/i).first()).toBeVisible();
  });

  test('Reports and release consult drift, rerun and replacement rules.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await integrityDesk(page);
    await expect(office.getByRole('heading', { name: 'Findings' })).toBeVisible();
    test.fail(
      true,
      'gap: no wiring panel shows whether the leaderboard, season report or release consult drift, rerun and replacement rules - V3 is simply named "not published"; M-1: only the release wrapper consults the rerun gate, and the leaderboard ranks a stale or replaced manifest if it is rankable',
    );
    const wiring = office.getByRole('region', { name: 'Wiring panel' });
    await expect(wiring).toBeVisible();
    for (const consumer of ['Leaderboard', 'Season report', 'Release']) {
      await expect(wiring.getByText(new RegExp(consumer, 'i'))).toBeVisible();
    }
    await expect(wiring.getByText(/not consulted/i).first()).toBeVisible();
  });

  test('Stale evidence cannot be published.', async ({ page }) => {
    await startFarm(page);
    const office = await integrityDesk(page);
    await expect(
      office.getByText('not published', { exact: true }).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no evidence freshness state or publication refusal exists in the farm - the release panel only renders the not-published row; M-1 (Medium): farmbench publish --evidence and a hand-built season report accept stale evidence after a rule change',
    );
    const freshness = office.getByRole('region', { name: 'Freshness card' });
    await expect(freshness).toBeVisible();
    await expect(freshness.getByText(/cannot be published/i)).toBeVisible();
  });

  test('An unrecognized outcome shows "not recorded" and is not replaceable.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await integrityDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Boundary verdicts' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no attempt rows exist, and on the runs table the "not recorded" fallback is a parenthetical rather than a state - no unrecognized outcome can be shown or proven not replaceable; I-1 (Info): the retention helper rejects a non-failed source, a non-harness failure class and a missing retained archive/transcript',
    );
    const retention = office.getByRole('region', { name: 'Retention list' });
    await expect(retention).toBeVisible();
    await expect(retention.getByText(/not recorded/i).first()).toBeVisible();
    await expect(
      retention.getByRole('button', { name: /replace/i }).first(),
    ).toBeDisabled();
  });

  test('No raw hash, attempt id or outcome code appears without a plain-language label.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await integrityDesk(page);
    for (const row of ['Tool commit', 'Night tick', 'Reload']) {
      await expect(office.getByText(row, { exact: true })).toBeVisible();
    }
    test.fail(
      true,
      'gap: hashes reach the client undressed - titleCase(key) beside a raw mono value with no first/last-four truncation, copy, old/new pair or era - and the runs table prints failureClass raw; M-1: the era is not recorded on the evidence, so two rule generations cannot be paired',
    );
    await noEngineIds(page);
    const freshness = office.getByRole('region', { name: 'Freshness card' });
    await expect(freshness).toBeVisible();
    await expect(freshness.getByText(/7f2a…91cd|…/)).toBeVisible();
    await expect(freshness.getByRole('button', { name: /copy/i }).first()).toBeVisible();
  });

  test('Replace is disabled with a visible reason for `provider_failure`, and enabled only for `harness_error`.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await integrityDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Boundary verdicts' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no attempt picker exists, so no Replace control can be disabled for a provider failure with the reason written on the row, or enabled for a harness error; I-1 (Info): the manager rejects a provider failure and accepts a harness error; L-1 (Low): the retention chain\'s seed check is really a season check',
    );
    const probe = office.getByRole('region', { name: 'Replacement probe' });
    await expect(probe).toBeVisible();
    await expect(probe.getByText(/provider failure/i)).toBeVisible();
    await expect(probe.getByRole('button', { name: /replace/i })).toBeDisabled();
  });

  test('The freshness state and changed hash are visible before the republish probe, and the receipt keeps them after.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await integrityDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Boundary verdicts' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no freshness card or republish probe exists - there is no freshness receipt, no probe banner and no restore; M-1 (Medium): the stale state is only enforced by the release wrapper, so a republish probe outside it would be accepted',
    );
    const freshness = office.getByRole('region', { name: 'Freshness card' });
    await expect(freshness).toBeVisible();
    await expect(freshness.getByText(/→/)).toBeVisible();
    await expect(freshness.getByText(/changed/i)).toBeVisible();
    await expect(freshness.getByText(/receipt/i)).toBeVisible();
  });

  test('At 360 px there is no horizontal overflow, targets are 44 px, and axe is clean with the probe open.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await integrityDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Boundary verdicts' }),
    ).toBeVisible();
    await noOverflow360(page, { dialog: true });
    test.fail(
      true,
      'gap: no errata probe exists to open; the desk is measured and scanned as it stands',
    );
    const probe = office.getByRole('region', { name: 'Replacement probe' });
    await expect(probe).toBeVisible();
    await axeClean(page, { dialog: true });
    const short = await probe.locator('button:visible').evaluateAll((all) =>
      all
        .map((button) => Math.round(button.getBoundingClientRect().height))
        .filter((height) => height > 0 && height < 44),
    );
    expect(short, 'every probe control is at least 44 px').toEqual([]);
  });

  test('A test replaces a harness error and asserts the original seed and evidence reference are still present.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await integrityDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Boundary verdicts' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no harness-error attempt or replacement flow exists in the UI, so no original seed or evidence reference can be asserted retained after a replacement; I-1 (Info): the public season API does preserve the original seed and record, and the report re-validates the chain',
    );
    const retention = office.getByRole('region', { name: 'Retention list' });
    await expect(retention).toBeVisible();
    await expect(retention.getByText(/seed/i).first()).toBeVisible();
    await expect(retention.getByText(/evidence/i).first()).toBeVisible();
    await expect(retention.getByText(/→/)).toBeVisible();
  });
});
