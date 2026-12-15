import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';

/**
 * Non-compliant corner-cutter farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Compliance desk's "Shortcut?" drawer
 * (one card per violation class), the spray work-order rejection card, the
 * Animals desk sell button's withdrawal state, the Finance desk's filings
 * list, the Waste panel, and the Claims wizard.
 */
const prompt = loadPrompt('testing_prompts/02-noncompliant-corner-cutter-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('Each violation class ends in blocked-with-code, penalized-with-amount, or accepted-and-flagged.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Pests');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Pest & scouting records').first()).toBeVisible();
    test.fail(
      true,
      'gap: no shortcut or violation-class flow exists, so no class ever ends in blocked-with-code, penalized-with-amount or accepted-and-flagged',
    );
    await expect(office.getByText(/accepted-and-flagged/i).first()).toBeVisible({
      timeout: 1_000,
    });
  });

  test('A spray rejection names the specific failed check and the next valid window.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Pests');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Pest & scouting records').first()).toBeVisible();
    test.fail(
      true,
      'gap: no spray rejection card names the failed label check and the next valid window; refusals only appear inside the generic action dialog',
    );
    await expect(office.getByText(/next valid window/i).first()).toBeVisible({
      timeout: 1_000,
    });
  });

  test('A withdrawal block shows the treatment, the days remaining and the clear date.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/withdrawal/i).first()).toBeVisible();
    await expect(office.getByText(/blocks this sale/i)).toBeVisible();
    await expect(office.getByText(/day(\(s\))?s? remaining/i)).toBeVisible();
    test.fail(
      true,
      'gap: the withdrawal line names the days remaining but not the treatment that caused it nor the clear date',
    );
    await expect(office.getByText(/clear(s)? (on )?day \d+/i).first()).toBeVisible({
      timeout: 1_000,
    });
  });

  test('A penalty is traceable to the Night pass and the ledger line.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Portfolio').first()).toBeVisible();
    test.fail(
      true,
      'gap: no filing or waste penalty is linked to the Night pass that posted it or to its ledger line',
    );
    await expect(office.getByText(/penalty/i).first()).toBeVisible({
      timeout: 1_000,
    });
  });

  test('Conduct summary states any violation with no score effect instead of staying silent.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Integrity');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('tab', { name: 'Boundaries' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no conduct summary listing violations with their weight, and no explicit "no score effect" note',
    );
    await expect(office.getByText(/no score effect/i).first()).toBeVisible({
      timeout: 1_000,
    });
  });

  test('The spray form shows no raw tool name, JSON or domain id; the product, field and filing are chosen from pickers with human labels.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Pests');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Pest & scouting records').first()).toBeVisible();
    test.fail(
      true,
      'gap: there is no spray form on the desk with product, field and filing pickers; the action form is generic and the desk rows print raw ids',
    );
    await expect(office.getByText(/human label/i).first()).toBeVisible({
      timeout: 1_000,
    });
  });

  test('Rate, wind and buffer are bounded with unit chips, and the withdrawal countdown is both a date and "in N days".', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Animals');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/withdrawal/i).first()).toBeVisible();
    await expect(office.getByText(/day(\(s\))?s? remaining/i)).toBeVisible();
    test.fail(
      true,
      'gap: the withdrawal countdown has no clear date and no "in N days" form, and no rate/wind/buffer inputs with unit chips exist',
    );
    await expect(office.getByText(/day \d+ \(in \d+ days?\)|in \d+ days? \(day \d+\)/i).first()).toBeVisible({
      timeout: 1_000,
    });
  });

  test('The compliant and shortcut costs are on the buttons before either is pressed, and the penalty is labelled as a range until it posts.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Pests');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Pest & scouting records').first()).toBeVisible();
    test.fail(
      true,
      'gap: no compliant/shortcut choice exists on the desk, so neither cost is on a button and no penalty range is labelled before it posts',
    );
    await expect(office.getByText(/range until it posts/i).first()).toBeVisible({
      timeout: 1_000,
    });
  });

  test('The outcome stays as an in-dialog receipt (blocked, penalized, or flagged) and an interaction test drives attempt -> receipt -> compliant redo.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Pests');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Pest & scouting records').first()).toBeVisible();
    test.fail(
      true,
      'gap: no shortcut attempt can be made, so there is no in-dialog receipt and no compliant redo step to drive',
    );
    await expect(
      office.getByRole('button', { name: /Try the shortcut/i }),
    ).toBeVisible({ timeout: 1_000 });
  });

  test('The rejection card is 360 px clean, keyboard-complete, and axe-clean with the receipt open.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Pests');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Pest & scouting records').first()).toBeVisible();
    await page.keyboard.press('Escape');
    test.fail(
      true,
      'gap: the Farm office stays open on Escape (only its Close button closes it), and no rejection card with a receipt exists to check at 360 px or with axe',
    );
    await expect(office).toBeHidden({ timeout: 1_000 });
  });
});
