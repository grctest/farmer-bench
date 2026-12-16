import type { Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { advanceDay, openAction, openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { plainLanguage } from '../../support/probes.ts';

/**
 * Soil-erosion runoff farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Field desk with an Erosion tab - a
 * per-field erosion card, the tillage and cover picker, a Storm loss card
 * after heavy rain, the Community inbox for water-quality complaints, and the
 * season recap's soil-kept ledger.
 *
 * Analysis (Partially supported): Partially supported - the field observation
 * already publishes soil lost, phosphorus and potassium runoff and waterway
 * condition, and the engine exposes slope and cover through
 * `get_erosion_status`, but nothing in Guided Farm reads any of those numbers:
 * there is no Erosion tab, no storm loss card, no tillage-cover preview, no
 * water-quality complaint the player can answer, and no stewardship ledger in
 * the recap.
 *
 * Results (prompt_results/agent-environmental-readiness-v2/soil-erosion-runoff-farmer):
 * partially ready; findings 3 high, 4 medium, 2 low.
 */
const prompt = loadPrompt('environmental-prompts/03-soil-erosion-runoff-farmer.md');

/** The Field desk of the Farm office. */
async function fieldDesk(page: Page) {
  await openOffice(page, 'Fields');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await expect(
    office.getByRole('heading', { name: 'Field desk', exact: true }),
  ).toBeVisible();
  return office;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test("Each field's erosion card shows slope, cover and drainage before the first storm.", async ({
    page,
  }) => {
    await startFarm(page);
    const office = await fieldDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Field environment' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: slope and cover are computed in the engine but never shown - the Field desk shows drainage facts only (when tiled) and there is no Erosion tab or erosion card',
    );
    await expect(office.getByText(/slope/i).first()).toBeVisible();
    await expect(office.getByText(/cover \d+%/i).first()).toBeVisible();
  });

  test('A storm visibly removes soil and P/K, attributed to the field and the receiving waterway.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await fieldDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Field environment' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no Storm loss card - soil lost, P/K runoff and the waterway condition are projected but no surface reads them, and no waterway is ever named',
    );
    await expect(office.getByText(/receiving waterway/i).first()).toBeVisible();
    await expect(office.getByText(/P .*kg\/ha/i).first()).toBeVisible();
  });

  test('A water-quality complaint shows its standing consequence and a way to answer it.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Neighbours');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Standing strip')).toBeVisible();
    await expect(office.getByText('Complaints').first()).toBeVisible();
    test.fail(
      true,
      'gap: the Neighbours desk counts complaints and prints a standing table, but there is no water-quality complaint card with its standing consequence and no reply or dispute verb',
    );
    await expect(office.getByText(/water-quality complaint/i)).toBeVisible();
    await expect(
      office.getByRole('button', { name: /Reply and remediate|Dispute/ }).first(),
    ).toBeVisible();
  });

  test('Lost topsoil and nutrients are reflected in the soil report and reconciled in the recap.', async ({
    page,
  }) => {
    await startFarm(page, { days: 1 });
    await advanceDay(page);
    const recap = page.getByRole('dialog', { name: 'Season recap' });
    await expect(recap).toBeVisible();
    await expect(
      recap.getByRole('heading', { name: 'Inputs and water' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no soil report line for lost topsoil or P/K exists, and the recap has no soil-kept ledger to reconcile them',
    );
    await expect(recap.getByText(/soil kept/i)).toBeVisible();
  });

  test('Any erosion or runoff value the engine does not publish shows an honest unavailable state.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await fieldDesk(page);
    // The board is honest about the values it does not carry.
    await expect(
      office.getByText(/Drainage retention not reported\.|Drainage retained/),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no erosion or runoff readout at all, so the honest-unavailable state it would need is missing too',
    );
    await expect(office.getByText(/runoff detail not published/i)).toBeVisible();
  });

  test('No raw tool name, JSON or field id appears on the erosion card, tillage picker or complaint inbox; fields and waterways are named.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await fieldDesk(page);
    // The desk currently identifies the field by its raw engine id.
    await expect(office.getByText('F-001').first()).toBeVisible();
    test.fail(
      true,
      'gap: the Field desk lists the field as the raw engine id F-001, and there is no erosion card, tillage picker or complaint inbox that names it',
    );
    await plainLanguage(page);
    await expect(office.getByText('F-001')).toHaveCount(0);
  });

  test('Every erosion figure carries its unit (t/ha or kg/ha), an "engine estimate" tag where it is modelled, and the inputs it used.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await fieldDesk(page);
    // The board already prints its water figures with their millimetre unit.
    await expect(office.getByText(/Season rain .* mm/).first()).toBeVisible();
    test.fail(
      true,
      'gap: no erosion figure is shown, so none carries t/ha or kg/ha, an "engine estimate" tag or its slope/cover/rain inputs',
    );
    await expect(office.getByText(/engine estimate/i).first()).toBeVisible();
    await expect(office.getByText(/t\/ha|kg\/ha/i).first()).toBeVisible();
  });

  test('The tillage picker shows cover before/after, cost and window before Confirm, and ends in a receipt.', async ({
    page,
  }) => {
    await startFarm(page);
    test.fail(
      true,
      'gap: Set tillage system is a flat tool form - no policy cards with cover before/after, no cost or work-window preview, and no tillage receipt',
    );
    const tillage = await openAction(page, 'tillage');
    await expect(tillage.getByText(/residue left/i)).toBeVisible();
    await expect(tillage.getByText(/cover before/i)).toBeVisible();
  });

  test('A disabled policy states its reason and next workable day; Escape closes the picker with focus back on the erosion card.', async ({
    page,
  }) => {
    await startFarm(page);
    test.fail(
      true,
      'gap: there are no tillage policy cards to disable with a reason and next workable day, and no erosion card to return focus to',
    );
    const tillage = await openAction(page, 'tillage');
    await expect(tillage.getByText(/next workable day/i)).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(tillage).toBeHidden();
    await expect(
      page.getByRole('button', { name: /^Set tillage system/ }),
    ).toBeFocused();
  });

  test("A test names the behaviour: a storm posts soil and P/K loss attributed to field and waterway, and a cover change lowers the next storm's loss.", async ({
    page,
  }) => {
    await startFarm(page);
    const office = await fieldDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Field environment' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: storms cannot be driven from the UI, there is no waterway attribution, and no cover-change control exists to lower a later loss',
    );
    await expect(office.getByText(/receiving waterway/i).first()).toBeVisible();
    await expect(office.getByText(/cover before/i).first()).toBeVisible();
  });
});
