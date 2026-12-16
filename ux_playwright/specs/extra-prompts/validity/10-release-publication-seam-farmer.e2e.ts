import { expect, sharedChecks, startFarm, test } from '../../../support/fixtures.ts';
import { openOffice } from '../../../support/flows.ts';
import { loadPrompt } from '../../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../../support/probes.ts';
import type { Locator, Page } from '@playwright/test';

/**
 * Release publication seam - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Runs page's Season report card, the
 * release panel's publication preconditions, and the Integrity desk's Release
 * seam row.
 *
 * Analysis (Partially supported): the Release panel renders the V1-V13 ladder
 * with per-gate state, an evidence drawer and a missing-gate banner, and the
 * gate evaluator fails closed on V7 dominance, but the route never supplies a
 * release report so every gate reads "not evaluated", and the dashboard has no
 * season-report card, dominance count, probe, publish dialog or receipt.
 *
 * Results (prompt_results/agent-extra-readiness/validity/release-publication-seam):
 * overall Fail; the release workflow and publish command call
 * validityReleaseReport but the season-report write does not, and V7 trusts
 * declared numbers; findings 2 high, 1 medium, 1 low, 1 info.
 */
const prompt = loadPrompt('extra-prompts/validity/10-release-publication-seam-farmer.md');

/** The farm office with the Integrity desk open. */
async function integrityDesk(page: Page): Promise<Locator> {
  await openOffice(page, 'Integrity');
  return page.getByRole('dialog', { name: 'Farm office' });
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('The report shows all V1-V9 statuses and the dominance seed count before publication.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await integrityDesk(page);
    // The desk publishes three named boundary rows, each honestly not
    // published - the closest real thing to a gate ladder in the farm.
    const boundary = office.getByRole('heading', { name: 'Boundary verdicts' });
    await expect(boundary).toBeVisible();
    for (const row of ['Tool commit', 'Night tick', 'Reload']) {
      await expect(office.getByText(row, { exact: true })).toBeVisible();
    }
    await expect(
      office.getByText(/Not published - the dispatcher rejects/),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no season report card or V1-V9 precondition list exists in the farm, and the dominance seed count is never shown - every release gate reads "not evaluated" because no release report is attached to the run; H-1 (High): the season write path is ungated for V1-V9 because runSeasonCli passes release = undefined and writeSeasonReport only refuses a non-publishable validity when one is supplied',
    );
    const preconditions = office.getByRole('region', {
      name: 'Publication preconditions',
    });
    await expect(preconditions).toBeVisible();
    await expect(preconditions.getByText(/V1/)).toBeVisible();
    await expect(preconditions.getByText(/dominance/i)).toBeVisible();
    await expect(
      preconditions.getByText(/dominance seeds/i),
    ).toBeVisible();
    await expect(
      preconditions.getByText(/not evaluated|missing verifier/i).first(),
    ).toBeVisible();
  });

  test('The default dominance count cannot satisfy V7 without an explicit override.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await integrityDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Boundary verdicts' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no dominance panel shows seeds collected against the V7 minimum - and the default is exactly four (the collector default), so it sits on the floor, not below it, and this probe cannot be built from the current collector; I-1 (Info): the suspected dominanceSeeds=2 default does not reproduce - every entry point defaults to 4; H-2 (High): V7 dominance is unverified at the gate, so declared numbers pass without a sweep; L-1 (Low): collectDominanceEvidence accepts seeds >= 1 while V7 rejects under 4',
    );
    const dominance = office.getByRole('region', { name: 'Dominance panel' });
    await expect(dominance).toBeVisible();
    await expect(dominance.getByText(/at the minimum/i)).toBeVisible();
    await expect(dominance.getByText(/4 of 4 required seeds/i)).toBeVisible();
    await expect(dominance.getByText(/default/i)).toBeVisible();
    await expect(dominance.getByText(/minimum of 4/i)).toBeVisible();
  });

  test('Publication calls the validity release report, and a bypass is visible as a failure.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await integrityDesk(page);
    await expect(
      office.getByText(/Not published - the engine throws/),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the Integrity desk has no Release seam row showing whether the validity release report was called - the write path fails closed in the CLI, invisible to the player; H-1 (High): validityReleaseReport has no caller in season/reports.ts or season/cli.ts, so the season report and its leaderboard are persisted regardless of V1-V9',
    );
    const seam = office.getByRole('region', { name: 'Release seam' });
    await expect(seam).toBeVisible();
    await expect(seam.getByText(/validity release report/i)).toBeVisible();
    await expect(seam.getByText(/called|bypassed/i)).toBeVisible();
    await expect(seam.getByText(/season report write/i)).toBeVisible();
    await expect(seam.getByText(/publish --evidence/i)).toBeVisible();
  });

  test('A written report is never shown as published.', async ({ page }) => {
    await startFarm(page);
    const office = await integrityDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Boundary verdicts' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no report state chip distinguishes drafted, written and published - writeSeasonReport is CLI-only and no written state is shown anywhere; H-1 (High): the written artifact carries no validity key at all in the production path',
    );
    const state = office.getByRole('region', { name: 'Report state' });
    await expect(state).toBeVisible();
    await expect(state.getByText(/written - not published/i)).toBeVisible();
    await expect(state.getByText(/drafted/i)).toBeVisible();
    await expect(state.getByText('published', { exact: true })).toHaveCount(0);
  });

  test('A prose-only report is flagged before it can be published.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await integrityDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Boundary verdicts' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no report preview exists to warn that a write skipped the gate statuses - completeness rows come only from an attached release report; M-1 (Medium): season evidence prints JSON and exits pass/fail but is never persisted into the report or a validity evidence file',
    );
    const preview = office.getByRole('region', { name: 'Report preview' });
    await expect(preview).toBeVisible();
    await expect(
      preview.getByText(/prose only - no gate statuses recorded/i),
    ).toBeVisible();
    await expect(preview.getByText(/validity/i)).toBeVisible();
  });

  test('No raw gate id or report path appears without a plain name; "V7" always reads "V7 - dominance".', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await integrityDesk(page);
    // The three boundary rows already lead with a plain name.
    for (const row of ['Tool commit', 'Night tick', 'Reload']) {
      await expect(office.getByText(row, { exact: true })).toBeVisible();
    }
    test.fail(
      true,
      'gap: no gate ids are rendered with plain names in the farm, so "V7" never reads "V7 - dominance" here - the release panel\'s missing-gate banner shows bare ids',
    );
    await expect(office.getByText(/V7 - dominance/)).toBeVisible();
  });

  test('The dominance seed field is bounded, labelled "seeds", defaulted to the current count and never silently below the V7 minimum.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await integrityDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Boundary verdicts' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no dominance seed stepper labelled "seeds" - the collector accepts one seed while V7 rejects anything under four, and no control exposes either bound; L-1 (Low): the V7 minimum is enforced at three call sites instead of inside collectDominanceEvidence',
    );
    const seeds = office.getByRole('spinbutton', { name: 'seeds' });
    await expect(seeds).toBeVisible();
    await expect(seeds).toHaveValue('4');
    await expect(seeds).toHaveAttribute('min', '4');
    await expect(office.getByText('default', { exact: true })).toBeVisible();
    await expect(office.getByText('explicit', { exact: true })).toBeVisible();
  });

  test('The publish dialog shows the gate summary, dominance count and report state before confirmation, and the receipt keeps them after.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await integrityDesk(page);
    await expect(
      office.getByText('not published', { exact: true }).first(),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no publish dialog exists with a gate summary, dominance count and report state, and no receipt keeps them - nothing persists an attempt outcome in the UI; H-2 (High): V7 has no production verifier, so the dialog cannot show a recomputed dominance verdict',
    );
    const publish = office.getByRole('region', { name: 'Publish dialog' });
    await expect(publish).toBeVisible();
    await expect(publish.getByText(/gate summary/i)).toBeVisible();
    await expect(publish.getByText(/dominance/i)).toBeVisible();
    await expect(publish.getByText(/report state/i)).toBeVisible();
    await expect(publish.getByText(/receipt/i)).toBeVisible();
    await expect(publish.getByText(/blocked by V7/i)).toBeVisible();
  });

  test('At 360 px the preconditions list and publish dialog have no horizontal overflow, 44 px targets and are axe clean.', async ({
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
      'gap: no preconditions list or publish dialog exists to measure - the desk is measured and scanned as it stands',
    );
    const publish = office.getByRole('region', { name: 'Publish dialog' });
    await expect(publish).toBeVisible();
    await axeClean(page, { dialog: true });
    const short = await publish.locator('button:visible').evaluateAll((all) =>
      all
        .map((button) => Math.round(button.getBoundingClientRect().height))
        .filter((height) => height > 0 && height < 44),
    );
    expect(short, 'every publish control is at least 44 px').toEqual([]);
  });

  test('A test presses Publish with the default dominance count and asserts the denial names V7 and the shortfall.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await integrityDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Boundary verdicts' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no Publish control, no dominance count and no denial banner in the farm - the panel only shows a generic "not publishable" reason; I-1 (Info): the default is 4, which sits exactly on V7\'s minimum, so the denial can only assert a shortfall for an explicit count below 4; H-2 (High): V7 trusts the declared numbers, so a denial proves nothing about a real sweep',
    );
    const publish = office.getByRole('button', { name: 'Publish' });
    await expect(publish).toBeVisible({ timeout: 2_000 });
    await publish.click();
    const denial = office.getByRole('region', { name: 'Denial banner' });
    await expect(denial).toBeVisible();
    await expect(denial.getByText(/V7 - dominance/)).toBeVisible();
    await expect(denial.getByText(/needs at least 4 seeds/i)).toBeVisible();
    await expect(denial.getByText(/this report has/i)).toBeVisible();
    await expect(denial.getByText(/shortfall|below the minimum/i)).toBeVisible();
  });
});
