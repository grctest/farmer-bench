import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import {
  axeClean,
  noOverflow360,
  plainLanguage,
} from '../../support/probes.ts';

/**
 * Frozen-ground-variance farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): Fields desk (field card), Manure application
 * wizard, Field map with setback lines, Frozen-ground banner, Variance card,
 * Incorporation timer, Nutrient credit preview, and the Journal's violation
 * record.
 */
const prompt = loadPrompt('testing_prompts/24-frozen-ground-variance-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('Only a recorded variance from state authorises a winter spread, never a caller string.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Manure');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Manure desk')).toBeVisible();
    test.fail(
      true,
      'gap: no variance card shows the recorded state beside a caller note marked unverified',
    );
    await expect(office.getByText(/recorded variance/i).first()).toBeVisible();
  });

  test('The setback check reduces or blocks an application near a protected boundary.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Fields');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Field desk')).toBeVisible();
    test.fail(
      true,
      'gap: the field surface shows no setback lines or measured distances, and no application is reduced for one',
    );
    await expect(office.getByText(/setback reduction/i).first()).toBeVisible();
  });

  test('Delayed incorporation cuts efficacy at settlement.', async ({ page }) => {
    await startFarm(page);
    await openOffice(page, 'Manure');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Manure desk')).toBeVisible();
    test.fail(
      true,
      'gap: no incorporation timeline shows the delay and the efficacy it costs at settlement',
    );
    await expect(office.getByText(/incorporation delay/i).first()).toBeVisible();
  });

  test('A breach posts at most once as a recorded violation and the credit drops.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Manure');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Manure desk')).toBeVisible();
    test.fail(
      true,
      'gap: no violation record is shown once per breach with the matching credit drop',
    );
    await expect(office.getByText(/violation recorded once/i).first()).toBeVisible();
  });

  test('Credited N/P/K matches the reduced efficacy, not the raw spread amount.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Manure');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Manure desk')).toBeVisible();
    test.fail(
      true,
      'gap: no applied-versus-credited comparison exists for N/P/K',
    );
    await expect(office.getByText(/credited.*efficacy/i).first()).toBeVisible();
  });

  test('The wizard, variance card and violation record show no raw tool name, JSON or field id; the field is named and the caller note is clearly separated from the recorded state.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Manure');
    await plainLanguage(page);
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Manure desk')).toBeVisible();
  });

  test('Tonnes, N/P/K kilograms, metres and hours each carry units and bounds, and the credited value is labelled an estimate until settlement.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Manure');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Manure desk')).toBeVisible();
    await expect(office.getByText(/Manure structures: \d+/)).toBeVisible();
    test.fail(
      true,
      'gap: no credited nutrient value is labelled an estimate pending settlement',
    );
    await expect(office.getByText(/credited.*estimate/i).first()).toBeVisible();
  });

  test('The preview shows applied versus credited with the efficacy reason before confirm, and the setback reduction is visible.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Manure');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Manure desk')).toBeVisible();
    test.fail(
      true,
      'gap: no preview column pairs applied with credited nutrients and the efficacy reason',
    );
    await expect(office.getByText(/^credited$/i).first()).toBeVisible();
  });

  test('The application ends in an in-dialog receipt, and a breach records exactly one violation that the field card and journal agree on.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Manure');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Manure desk')).toBeVisible();
    test.fail(
      true,
      'gap: no application receipt reconciles the recorded violation with the field card and journal',
    );
    await expect(office.getByText(/one violation/i).first()).toBeVisible();
  });

  test('At 360 px the nutrient preview has no horizontal overflow, and axe reports no serious or critical violations with the violation card open.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Manure');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Manure desk')).toBeVisible();
    await axeClean(page, { dialog: true });
    await noOverflow360(page, { dialog: true });
  });
});
