import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice, openTray } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import {
  axeClean,
  noEngineIds,
  noOverflow360,
  plainLanguage,
} from '../../support/probes.ts';

/**
 * Revenue protection guarantee - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a "Revenue Protection" card, a Season
 * Monitor with the two price lines, and a Harvest Settlement screen at year
 * end.
 */
const prompt = loadPrompt('sales-prompts/70-revenue-protection-guarantee-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A student can compare coverage, enroll and understand the guarantee without JSON or tool names.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office).toBeVisible();
    await plainLanguage(page);
    test.fail(
      true,
      'gap: there is no Revenue Protection card or coverage-comparison surface on the Money desk',
    );
    await expect(office.getByText(/revenue protection/i)).toBeVisible();
  });

  test('The guarantee formula is shown with the current inputs.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office).toBeVisible();
    test.fail(
      true,
      'gap: no guarantee meter or "APH x coverage x price" formula is rendered',
    );
    await expect(office.getByText(/APH.*coverage.*price/i)).toBeVisible();
  });

  test('Projected and harvest prices are both visible and their effect is explained.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office).toBeVisible();
    test.fail(
      true,
      'gap: there is no Season Monitor with projected and harvest price lines or a "what changed" note',
    );
    await expect(office.getByText(/projected price/i)).toBeVisible();
    await expect(office.getByText(/harvest price/i)).toBeVisible();
  });

  test('The premium and subsidy are shown separately.', async ({ page }) => {
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office).toBeVisible();
    test.fail(
      true,
      'gap: the Money desk shows no revenue-protection premium or subsidy lines',
    );
    await expect(office.getByText(/subsidy/i)).toBeVisible();
  });

  test('A price or APH typed in by the player has no effect on the guarantee.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office).toBeVisible();
    test.fail(
      true,
      'gap: the price and APH inputs are not shown read-only or labelled as engine values, so a typed value cannot be proven ignored',
    );
    await expect(office.getByText(/read-only|from the engine/i)).toBeVisible();
  });

  test('A duplicate or late claim pays nothing and shows the existing claim or deadline.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office).toBeVisible();
    test.fail(
      true,
      'gap: no duplicate or late revenue claim state with an existing-claim or deadline card exists',
    );
    await expect(office.getByText(/already exists|after the deadline/i)).toBeVisible();
  });

  test('The year-end indemnity posts once and is visible in the journal/inbox.', async ({
    page,
  }) => {
    await startFarm(page);
    await openTray(page, 'Journal');
    const turns = page.getByRole('region', { name: /Journal turns/ });
    await expect(turns).toBeVisible();
    test.fail(
      true,
      'gap: no revenue-protection indemnity can post, so the journal has no single year-end indemnity line',
    );
    await expect(turns.getByText(/indemnity/i)).toBeVisible();
  });

  test('No raw tool name, JSON or policy id appears on the policy card or settlement; coverage levels are named by what they promise.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office).toBeVisible();
    await noEngineIds(page);
    await plainLanguage(page);
    test.fail(
      true,
      'gap: there is no policy card or settlement screen, and no coverage levels named by what they promise',
    );
    await expect(office.getByText(/coverage level/i)).toBeVisible();
  });

  test('Every number is bounded and unit-labelled: acres cap at the insured acres, and guarantee, premium and subsidy carry $ with the formula shown.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office).toBeVisible();
    test.fail(
      true,
      'gap: there is no enrollment form with bounded acres and $ guarantee, premium and subsidy figures',
    );
    await expect(office.getByText(/guarantee/i)).toBeVisible();
  });

  test('Current state sits beside the choice: the two prices and the current guarantee are visible while comparing coverage levels.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office).toBeVisible();
    test.fail(
      true,
      'gap: there is no coverage-level comparison showing the two prices and the current guarantee beside it',
    );
    await expect(office.getByText(/current guarantee/i)).toBeVisible();
  });

  test('Enrollment and settlement each end in an in-dialog receipt, and a "no claim" year explains why.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office).toBeVisible();
    test.fail(
      true,
      'gap: there is no enrollment or settlement dialog and no "no claim" explanation',
    );
    await expect(office.getByText(/no claim/i)).toBeVisible();
  });

  test('A 360 px render of the coverage table and settlement has no horizontal overflow and passes axe with no serious/critical findings.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office).toBeVisible();
    test.fail(
      true,
      'gap: there is no coverage table or settlement screen on the Money desk',
    );
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
    await expect(office.getByRole('table')).toBeVisible();
  });
});
