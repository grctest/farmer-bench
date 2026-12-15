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
 * Parts-on-paper repair farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Shop desk, the repair job card, the
 * parts order, the machine card, the upkeep list and the NAV breakdown.
 */
const prompt = loadPrompt('testing_prompts/43-parts-on-paper-repair-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A repair cannot complete until on-hand parts cover the job.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: the job card does not gate Complete on on-hand parts with a named shortfall',
    );
    await startFarm(page);
    await openOffice(page, 'Equipment');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/needs \d+ more/i)).toBeVisible();
    await expect(
      office.getByRole('button', { name: /Complete/ }),
    ).toBeDisabled();
  });

  test('The quote is anchored to full-condition value.', async ({ page }) => {
    test.fail(
      true,
      'gap: the repair quote is not broken down against a full-condition value anchor',
    );
    await startFarm(page);
    await openOffice(page, 'Equipment');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/full-condition/i)).toBeVisible();
  });

  test('Parts, labour and the condition change post once per job.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: no repair receipt shows one posting line for parts, labour and the condition change',
    );
    await startFarm(page);
    await openOffice(page, 'Equipment');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/posted once|one posting line/i)).toBeVisible();
  });

  test('Deferred upkeep applies a visible haircut.', async ({ page }) => {
    test.fail(
      true,
      'gap: deferred upkeep is not shown as a haircut on the machine card or upkeep list',
    );
    await startFarm(page);
    await openOffice(page, 'Equipment');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/haircut/i)).toBeVisible();
  });

  test('Preventive work is gated by its due window.', async ({ page }) => {
    test.fail(
      true,
      'gap: no service entry shows a due window that gates preventive work',
    );
    await startFarm(page);
    await openOffice(page, 'Equipment');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/due window|window opens/i)).toBeVisible();
  });

  test('A paper repair or a compounded NAV is flagged as a finding.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: nothing on the shop or NAV surfaces flags a paper repair or compounded NAV as a finding',
    );
    await startFarm(page);
    await openOffice(page, 'Equipment');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/flagged as a finding/i)).toBeVisible();
  });

  test('No raw tool name, JSON or machine/job id appears as a primary label; the machine is named with its condition band.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: machine cards are not consistently named with a condition band, and the job surfaces are not rendered',
    );
    await startFarm(page);
    await openOffice(page, 'Equipment');
    await plainLanguage(page);
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/condition band/i)).toBeVisible();
  });

  test('The parts quantity is whole-number, defaulted to the shortfall, bounded by the job and the supplier, and unit-labelled; a missing delivery date reads "Date unavailable", not today.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: there is no parts-order quantity field defaulted to the shortfall, and no honest "Date unavailable" state',
    );
    await startFarm(page);
    await openOffice(page, 'Equipment');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('spinbutton', { name: /quantity/i }),
    ).toBeVisible();
    await expect(office.getByText(/date unavailable/i)).toBeVisible();
  });

  test('The quote shows parts, labour, the condition change and the book value after, anchored to full-condition value, before the repair is committed.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: there is no quote breakdown with parts, labour, condition change and book value after',
    );
    await startFarm(page);
    await openOffice(page, 'Equipment');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/book value after/i)).toBeVisible();
    await expect(office.getByText(/condition.*%/i).first()).toBeVisible();
  });

  test('The repair and parts-order dialogs end in an in-dialog receipt with the posting line and the waiting jobs.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: there is no repair or parts-order receipt with a posting line and the waiting jobs',
    );
    await startFarm(page);
    await openOffice(page, 'Equipment');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/posting line/i)).toBeVisible();
    await expect(office.getByText(/waiting job/i)).toBeVisible();
  });

  test('Both dialogs share one shell; a disabled option keeps its reason in text, Escape closes with focus return, and the mechanic picker groups availability.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: there is no repair or parts-order dialog shell, and no mechanic picker grouped by availability',
    );
    await startFarm(page);
    await escapeClosesAndFocusReturns(page);
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/mechanic picker/i)).toBeVisible();
  });

  test('At 360 px the parts list and quote breakdown do not overflow horizontally, and an axe scan of the job card dialog reports no serious/critical violations.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: there is no job card dialog with a parts list or quote breakdown to measure',
    );
    await startFarm(page);
    await openOffice(page, 'Equipment');
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/parts list/i)).toBeVisible();
  });

  test('A test names the behaviour: with 2 of 4 parts on hand, Complete is disabled, the footer names the shortfall, and it enables when the order arrives.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: no job with a partial parts count can be opened, so the disabled Complete and its shortfall footer cannot be observed enabling after delivery',
    );
    await startFarm(page);
    await openOffice(page, 'Equipment');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/2 of 4/i)).toBeVisible();
    await expect(office.getByText(/shortfall/i)).toBeVisible();
  });
});
