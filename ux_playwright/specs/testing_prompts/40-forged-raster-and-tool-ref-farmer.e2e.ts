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
 *
 * Analysis (Partially supported): Partially supported - the Field desk already
 * publishes a Grid drawer and Zone Board that read only engine values
 * (per-zone strips, Night-close quality, committed stamps) and the engine
 * applies each zone commit once and validates tool references against the live
 * registry; but no surface labels the raster summary as advisory, no commit
 * preview lists the record values it will use, there is no
 * summary-versus-record diff chip, and an unknown reference is a dispatcher
 * error rather than a diagnostics row.
 */
const prompt = loadPrompt('testing_prompts/40-forged-raster-and-tool-ref-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A forged summary never changes settlement or graded yield.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Fields');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // The Zone board already publishes only engine values.
    await expect(office.getByText('Zone board')).toBeVisible();
    await expect(
      office.getByText('Per field · only values the observation publishes'),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no summary input and no summary-versus-record comparison, so nothing can show a forged summary losing to the record',
    );
    await expect(office.getByText(/record wins/i)).toBeVisible();
  });

  test('Zone commits and prices read the persisted grid.', async ({ page }) => {
    await startFarm(page);
    await openOffice(page, 'Fields');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Zone board')).toBeVisible();
    await expect(office.getByRole('columnheader', { name: 'Quality' })).toBeVisible();
    test.fail(
      true,
      'gap: there is no zone commit dialog that lists the persisted grid values it will read - the committed badge only appears after the fact',
    );
    await expect(office.getByText(/persisted grid/i)).toBeVisible();
  });

  test('The spray-deposit kernel has no live caller that produces tissue damage.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Fields');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Zone board')).toBeVisible();
    test.fail(
      true,
      'gap: there is no kernel card - the uncalled sprayDepositCell and the live spray-damage path are both invisible, so the advisory status is never stated',
    );
    await expect(office.getByText(/no live caller/i)).toBeVisible();
  });

  test('An unknown tool reference is caught exactly once.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Fields');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Zone board')).toBeVisible();
    test.fail(
      true,
      'gap: an unknown reference surfaces as a raw dispatcher error with no once-only diagnostics row and no reference list with registration state',
    );
    await expect(office.getByText(/unknown tool/i)).toBeVisible();
    await expect(office.getByText(/exactly once/i)).toBeVisible();
  });

  test('Validation does not fire twice or accept the reference after a reload.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Fields');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Zone board')).toBeVisible();
    test.fail(
      true,
      'gap: the validator is fail-closed on the server but no player-facing row shows a single result that survives a reload',
    );
    await expect(office.getByText(/after a reload/i)).toBeVisible();
  });

  test('A commit that follows a forged summary is flagged as a finding.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Fields');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Zone board')).toBeVisible();
    test.fail(
      true,
      'gap: no surface records the summary a commit was based on, so a commit following a forged summary has nowhere to be held as a finding',
    );
    await expect(office.getByText(/flagged as a finding/i)).toBeVisible();
  });

  test('No raw tool name, JSON, zone id or reference key appears as a primary label; the unknown reference is quoted by the name the player typed, in a sentence.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Fields');
    await plainLanguage(page);
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Zone board')).toBeVisible();
    test.fail(
      true,
      'gap: the Zone board leads with raw field and zone ids in mono, and there is no reference check row to quote the typed name back in a sentence',
    );
    await expect(office.getByText(/quoted by the name/i)).toBeVisible();
  });

  test('The zone picker is a named list, the operation a bounded select, and every grid value unit-labelled; no summary value is shown without its "advisory" tag.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Fields');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Zone board')).toBeVisible();
    test.fail(
      true,
      'gap: zones are table rows, not a picker, and no value carries an advisory tag - the grid is presented as the field itself',
    );
    await expect(
      office.getByRole('combobox', { name: /zone/i }),
    ).toBeVisible();
    await expect(office.getByText(/advisory/i).first()).toBeVisible();
  });

  test('The commit preview shows the record values it will use, and the receipt repeats them, before and after commitment.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Fields');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Zone board')).toBeVisible();
    test.fail(
      true,
      'gap: zone commit has no dialog of its own - the generic ticket carries no record block and no receipt repeats the values used',
    );
    await expect(office.getByText(/record values/i)).toBeVisible();
  });

  test('The commit and run-start dialogs share one shell; Escape closes with focus return, and the diagnostics row is announced once as a live region.', async ({
    page,
  }) => {
    await startFarm(page);
    // The generic action shell already traps focus, closes on Escape and
    // restores the opener.
    await escapeClosesAndFocusReturns(page);
    await openOffice(page, 'Fields');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Zone board')).toBeVisible();
    test.fail(
      true,
      'gap: there is no commit or run-start dialog shell, and the diagnostics row does not exist as a live region',
    );
    await expect(office.getByText(/live region/i)).toBeVisible();
  });

  test('At 360 px the summary/record comparison does not overflow horizontally, and an axe scan of the commit dialog reports no serious/critical violations.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Fields');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Zone board')).toBeVisible();
    await axeClean(page, { dialog: true });
    await noOverflow360(page, { dialog: true });
    test.fail(
      true,
      'gap: there is no summary/record comparison or commit dialog to measure',
    );
    await expect(
      office.getByText(/summary.*record|record.*summary/i),
    ).toBeVisible();
  });

  test('A test names the behaviour: feeding a doctored summary into a commit leaves the receipt values equal to the persisted grid.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Fields');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Zone board')).toBeVisible();
    test.fail(
      true,
      'gap: no summary can be doctored and fed into a commit, so receipt values cannot be compared with the persisted grid',
    );
    await expect(office.getByText(/doctored summary/i)).toBeVisible();
  });
});
