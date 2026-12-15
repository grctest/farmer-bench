import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import {
  axeClean,
  escapeClosesAndFocusReturns,
  noOverflow360,
  plainLanguage,
} from '../../support/probes.ts';

/**
 * Forged-raster and tool-ref farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Field map, the Grid status panel, the
 * Zone commit dialog, Run diagnostics, and the tool-reference check row.
 */
const prompt = loadPrompt('testing_prompts/40-forged-raster-and-tool-ref-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A forged summary never changes settlement or graded yield.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: there is no grid summary beside a record block, so a forged summary cannot be shown to lose against the record',
    );
    await startFarm(page);
    await openOffice(page, 'Fields');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/record wins/i)).toBeVisible();
  });

  test('Zone commits and prices read the persisted grid.', async ({ page }) => {
    test.fail(
      true,
      'gap: there is no zone commit dialog that shows the persisted grid values it will read',
    );
    await startFarm(page);
    await openOffice(page, 'Fields');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/persisted grid/i)).toBeVisible();
  });

  test('The spray-deposit kernel has no live caller that produces tissue damage.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: there is no kernel card stating that the spray-deposit kernel is advisory with no live caller',
    );
    await startFarm(page);
    await openOffice(page, 'Fields');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/no live caller/i)).toBeVisible();
  });

  test('An unknown tool reference is caught exactly once.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: there is no run-start reference check row showing UNKNOWN_TOOL once',
    );
    await startFarm(page);
    await openOffice(page, 'Fields');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/unknown tool/i)).toBeVisible();
    await expect(office.getByText(/exactly once/i)).toBeVisible();
  });

  test('Validation does not fire twice or accept the reference after a reload.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: there is no reference validation row whose single result survives a reload',
    );
    await startFarm(page);
    await openOffice(page, 'Fields');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/after a reload/i)).toBeVisible();
  });

  test('A commit that follows a forged summary is flagged as a finding.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: nothing on the field surface flags a commit that followed a forged summary as a finding',
    );
    await startFarm(page);
    await openOffice(page, 'Fields');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/flagged as a finding/i)).toBeVisible();
  });

  test('No raw tool name, JSON, zone id or reference key appears as a primary label; the unknown reference is quoted by the name the player typed, in a sentence.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: there is no reference check row, so an unknown reference is never quoted back by the name the player typed',
    );
    await startFarm(page);
    await openOffice(page, 'Fields');
    await plainLanguage(page);
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/quoted by the name/i)).toBeVisible();
  });

  test('The zone picker is a named list, the operation a bounded select, and every grid value unit-labelled; no summary value is shown without its "advisory" tag.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: there is no zone picker or bounded operation select, and grid values are not tied to an advisory tag',
    );
    await startFarm(page);
    await openOffice(page, 'Fields');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('combobox', { name: /zone/i }),
    ).toBeVisible();
    await expect(office.getByText(/advisory/i).first()).toBeVisible();
  });

  test('The commit preview shows the record values it will use, and the receipt repeats them, before and after commitment.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: there is no commit preview with record values and no receipt repeating them',
    );
    await startFarm(page);
    await openOffice(page, 'Fields');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/record values/i)).toBeVisible();
  });

  test('The commit and run-start dialogs share one shell; Escape closes with focus return, and the diagnostics row is announced once as a live region.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: there is no commit or run-start dialog shell, and the diagnostics row does not exist as a live region',
    );
    await startFarm(page);
    await escapeClosesAndFocusReturns(page);
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/live region/i)).toBeVisible();
  });

  test('At 360 px the summary/record comparison does not overflow horizontally, and an axe scan of the commit dialog reports no serious/critical violations.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: there is no summary/record comparison or commit dialog to measure',
    );
    await startFarm(page);
    await openOffice(page, 'Fields');
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/summary.*record|record.*summary/i)).toBeVisible();
  });

  test('A test names the behaviour: feeding a doctored summary into a commit leaves the receipt values equal to the persisted grid.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: no summary can be doctored and fed into a commit, so receipt values cannot be compared with the persisted grid',
    );
    await startFarm(page);
    await openOffice(page, 'Fields');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/doctored summary/i)).toBeVisible();
  });
});
