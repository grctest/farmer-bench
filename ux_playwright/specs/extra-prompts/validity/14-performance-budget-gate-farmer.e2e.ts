import { expect, sharedChecks, startFarm, test } from '../../../support/fixtures.ts';
import { openOffice } from '../../../support/flows.ts';
import { loadPrompt } from '../../../support/prompts.ts';
import { axeClean, noEngineIds, noOverflow360 } from '../../../support/probes.ts';
import type { Locator, Page } from '@playwright/test';

/**
 * Performance budget gate - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Integrity desk's Performance card, the
 * run report's Performance section, and the performance entry on the release
 * panel.
 *
 * Analysis (Not supported): the performance budgets, committed baseline, p95
 * comparison and profile gate exist in validity code and feed the collection's
 * `publishable`, but the dashboard has no performance surface at all: no budget
 * table, baseline panel, breach probe or wiring row, and the release evidence
 * list does not even name performance as not published.
 */
const prompt = loadPrompt('extra-prompts/validity/14-performance-budget-gate-farmer.md');

/** The farm office with the Integrity desk open. */
async function integrityDesk(page: Page): Promise<Locator> {
  await openOffice(page, 'Integrity');
  return page.getByRole('dialog', { name: 'Farm office' });
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('Every budget label shows warmup, median, p95 and its budget or a "not exercised" state.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await integrityDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Boundary verdicts' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the Integrity desk has no Performance card or budget table - no performance projection exists in protocol.ts or any route, and warmup is a profile-level sample count, not a measured time per label',
    );
    const table = office.getByRole('region', { name: 'Budget table' });
    await expect(table).toBeVisible();
    for (const column of ['warmup', 'median', 'p95', 'budget']) {
      await expect(table.getByText(new RegExp(column, 'i')).first()).toBeVisible();
    }
    await expect(table.getByText(/not exercised/i).first()).toBeVisible();
  });

  test('A p95 above the committed tolerance is reported as a failure.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await integrityDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Boundary verdicts' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no baseline comparison is shown, and the path that gates release uses the non-strict comparison, which silently skips a label missing from the baseline - only the profile command uses the strict comparison that fails it',
    );
    const probe = office.getByRole('region', { name: 'Breach probe' });
    await expect(probe).toBeVisible();
    await expect(probe.getByText(/tolerance/i)).toBeVisible();
    await expect(probe.getByText(/failure/i)).toBeVisible();
  });

  test('A missing baseline shows "no baseline", never pass.', async ({ page }) => {
    await startFarm(page);
    const office = await integrityDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Boundary verdicts' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no baseline panel exists, and the gating path literally skips a missing label with a continue - a missing baseline can be read as a pass',
    );
    const baseline = office.getByRole('region', { name: 'Baseline panel' });
    await expect(baseline).toBeVisible();
    await expect(baseline.getByText(/no baseline/i).first()).toBeVisible();
    await expect(baseline.getByText(/local-reference-v1/i)).toBeVisible();
  });

  test('A performance or calibration failure is wired into release, or its absence is shown as a finding.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await integrityDesk(page);
    await expect(office.getByRole('heading', { name: 'Findings' })).toBeVisible();
    test.fail(
      true,
      'gap: performance reaches the collection\'s publishable but evaluatePublicationGate never consumes it - the workflow catches it only at the end with the generic release-evidence block reason, and calibration decisions are JSON-only',
    );
    const wiring = office.getByRole('region', { name: 'Wiring panel' });
    await expect(wiring).toBeVisible();
    await expect(wiring.getByText(/performance/i)).toBeVisible();
    await expect(wiring.getByText(/consumes|does not consume/i).first()).toBeVisible();
  });

  test('An advisory profile is labelled and never shown as a passing gate.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await integrityDesk(page);
    // The desk already refuses a borrowed pass colour for unpublished boundaries.
    await expect(office.getByText('not published', { exact: true }).first()).toBeVisible();
    test.fail(
      true,
      'gap: no profile is shown at all, and performanceProfileGate has no caller outside its own file - nothing distinguishes an advisory profile from a gate',
    );
    const wiring = office.getByRole('region', { name: 'Wiring panel' });
    await expect(wiring).toBeVisible();
    await expect(wiring.getByText(/advisory only|does not gate/i)).toBeVisible();
    await expect(wiring.getByText('pass', { exact: true })).toHaveCount(0);
  });

  test('No raw label id or baseline path appears without a plain name and a unit.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await integrityDesk(page);
    for (const row of ['Tool commit', 'Night tick', 'Reload']) {
      await expect(office.getByText(row, { exact: true })).toBeVisible();
    }
    test.fail(
      true,
      'gap: no budget labels are rendered with a plain name and a unit - the budget table does not exist - while the desk shows raw ids and hashes elsewhere',
    );
    await noEngineIds(page);
    const table = office.getByRole('region', { name: 'Budget table' });
    await expect(table).toBeVisible();
    await expect(table.getByText(/ms\b/).first()).toBeVisible();
  });

  test('Every time is in milliseconds, bounded, and shown with its budget or a "not exercised" state.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await integrityDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Boundary verdicts' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no millisecond readouts or budget states exist on the desk - PerformanceSample carries p50, p95, min, max and samples but no route serves them',
    );
    const table = office.getByRole('region', { name: 'Budget table' });
    await expect(table).toBeVisible();
    await expect(table.getByText(/ms\b/).first()).toBeVisible();
    await expect(table.getByText(/not exercised/i).first()).toBeVisible();
  });

  test('The breach probe preselects the inspected label, cannot silently clamp, and the card keeps both values.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await integrityDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Boundary verdicts' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no breach probe exists - no probe concept exists in client or server, so nothing can preselect a label, avoid clamping or keep both values side by side',
    );
    const probe = office.getByRole('region', { name: 'Breach probe' });
    await expect(probe).toBeVisible();
    await expect(probe.getByText(/expected/i)).toBeVisible();
    await expect(probe.getByText(/observed/i)).toBeVisible();
    await expect(probe.getByRole('button', { name: /restore/i })).toBeVisible();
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
      'gap: no breach probe exists to open; the desk is measured and scanned as it stands',
    );
    const probe = office.getByRole('region', { name: 'Breach probe' });
    await expect(probe).toBeVisible();
    await axeClean(page, { dialog: true });
    const short = await probe.locator('button:visible').evaluateAll((all) =>
      all
        .map((button) => Math.round(button.getBoundingClientRect().height))
        .filter((height) => height > 0 && height < 44),
    );
    expect(short, 'every probe control is at least 44 px').toEqual([]);
  });

  test('A test inflates a p95 past tolerance and asserts the comparison reports a failure.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await integrityDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Boundary verdicts' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no p95 value to inflate and no comparison that could report a failure - the comparison only exists in CLI output',
    );
    const probe = office.getByRole('region', { name: 'Breach probe' });
    await expect(probe).toBeVisible();
    const stepper = probe.getByRole('spinbutton', { name: /p95/i });
    await expect(stepper).toBeVisible();
    await stepper.fill('999999');
    await expect(probe.getByText(/exceeded|failure/i).first()).toBeVisible();
  });
});
