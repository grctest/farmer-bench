import type { Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../../support/fixtures.ts';
import { openAction, openOffice } from '../../../support/flows.ts';
import { loadPrompt } from '../../../support/prompts.ts';
import {
  axeClean,
  noEngineIds,
  noOverflow360,
} from '../../../support/probes.ts';

/**
 * Burn-threshold farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Farm map's Burn layer, the field card's
 * nutrient and spray rows, the spray/fertilize dialog with its coverage brush
 * and burn-risk meter, the morning journal entry after a pass, and the Season
 * report's Spatial evidence card.
 *
 * Analysis (Partially supported): the Field desk renders the engine
 * burn-threshold table, bounded per-zone burn counts from the Night close and
 * a half-versus-whole application receipt with match/differs stamps, but there
 * is no Burn layer on the map, no coverage brush with a pre-commit burn
 * estimate, and no half-versus-whole comparison before the pass is committed.
 *
 * Results (prompt_results/agent-extra-readiness/spatial/01-burn-threshold-farmer):
 * NOT READY; findings 2 high, 5 medium, 2 low - per-zone fertilizer never
 * reaches the grid N/P/K rasters (H1) and zone spray damage never reaches grid
 * damage, spray deposit or field quality (H2), so a tool-driven burn is
 * unreachable in a live run; partial coverage is a uniform rate cap, not
 * per-cell application (L1).
 */
const prompt = loadPrompt('extra-prompts/spatial/01-burn-threshold-farmer.md');

/** Close a one-day season so the Season report's evidence card can be read. */
async function finishSeason(page: Page): Promise<void> {
  await startFarm(page, { days: 1 });
  await page.getByRole('button', { name: 'Rest…' }).click();
  const sleep = page.getByRole('dialog', { name: 'Sleep' });
  await expect(sleep).toBeVisible();
  await sleep.getByRole('button', { name: 'Next morning' }).click();
  await expect(page.getByRole('dialog', { name: 'Season recap' })).toBeVisible();
}

/** Open the Fields desk and return the office dialog. */
async function fieldsDesk(page: Page) {
  await startFarm(page);
  await openOffice(page, 'Fields');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await expect(office.getByText('Field desk')).toBeVisible();
  return office;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('The Burn layer shades worked cells only; unworked cells are never shown as burned.', async ({
    page,
  }) => {
    const office = await fieldsDesk(page);
    // The engine rule is already published in words, and the burn view is
    // honestly unavailable until a Night close publishes per-zone counts.
    await expect(
      office.getByText(/Burn thresholds · engine rules, checked per cell/),
    ).toBeVisible();
    await expect(
      office.getByText(/Burn layer: unavailable - no Night close has published per-zone burn counts yet/),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no Burn layer on the farm map - the schematic field tiles carry no overlay, and burn is only a table in the Field desk. Worse, H1 (High): fertilizer applications never write the grid N/P/K rasters burnFactorsForSoil reads, and L1 (Low): coverageCappedRate applies a uniform cap so a 2x half pass becomes a 1x whole-zone pass and no cell ever sees the over-rate',
    );
    await expect(office.getByRole('region', { name: /Burn layer/ })).toBeVisible();
  });

  test('A half-field pass at double rate shows the same burn severity on worked cells as a whole-field pass at the same total rate, or an honest unavailable state explains why not.', async ({
    page,
  }) => {
    const office = await fieldsDesk(page);
    await expect(office.getByText('Field desk')).toBeVisible();
    test.fail(
      true,
      'gap: no comparison drawer exists - the grid application receipt prints a whole-field equivalence line only after a pass, and there is no side-by-side burn severity. H1 (High) and H2 (High) mean neither half-field nor whole-field application produces an observable burn to compare, and L1 caps the half pass back to the whole-zone rate',
    );
    await expect(office.getByText('Half-field at 2x')).toBeVisible();
    await expect(office.getByText('Whole field at 1x')).toBeVisible();
  });

  test('Standard seasons show whole-field values with a visible reason, never a fake cell grid.', async ({
    page,
  }) => {
    const office = await fieldsDesk(page);
    // This season really is cell-simulated: the grid drawer publishes the
    // requested cell size and field geometry instead of faking a grid.
    await expect(office.getByText(/geometry:/).first()).toBeVisible();
    await expect(office.getByText(/requested \d+ m/).first()).toBeVisible();
    test.fail(
      true,
      'gap: the app runs the single realism ruleset, so no Standard-season notice exists; a Standard season would show cell tables instead of a whole-field fallback with its reason',
    );
    await expect(
      office.getByText(/Zones and cells are simulated in Realism seasons/),
    ).toBeVisible();
  });

  test('Burned cells produce a downstream quality or value delta in the same season.', async ({
    page,
  }) => {
    const office = await fieldsDesk(page);
    await expect(office.getByText('Burn', { exact: true })).toBeVisible();
    test.fail(
      true,
      'gap: the burn table reports burned cells, floor cells and a worst factor, but no quality or value delta attributable to the burn. H2 (High): zone spray damage is an advisory record consumed only by describeFieldZones, so phytotoxicity cannot change q_day, yield or NAV',
    );
    await expect(office.getByText(/quality delta|value delta/i).first()).toBeVisible();
  });

  test('The Spatial evidence rows are pass, fail or unavailable, each linked to its evidence.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: evidence rows read "reported"/"not reported" with a free-text value, not pass/fail/unavailable, and none carries a link to its evidence',
    );
    await finishSeason(page);
    const recap = page.getByRole('dialog', { name: 'Season recap' });
    const spatial = recap.locator('section', { hasText: 'Spatial evidence' });
    await expect(spatial.getByText('Burn threshold')).toBeVisible();
    await expect(spatial.getByText(/^(pass|fail|unavailable)$/).first()).toBeVisible();
    await expect(spatial.getByRole('link').first()).toBeVisible();
  });

  test('The comparison refuses unequal total rates or explains the difference.', async ({
    page,
  }) => {
    const office = await fieldsDesk(page);
    await expect(office.getByText('Field desk')).toBeVisible();
    test.fail(
      true,
      'gap: there is no comparison control, so unequal total rates are neither refused nor explained',
    );
    await expect(
      office.getByRole('button', { name: /Match total rate/ }),
    ).toBeVisible();
  });

  test('No raw tool name, JSON or id (field id, product id, mask id) appears on the burn layer, the dialog or the receipt; ids live only in a details disclosure.', async ({
    page,
  }) => {
    const office = await fieldsDesk(page);
    test.fail(
      true,
      'gap: the Zone board and Grid telemetry print raw field ids and zone ids in monospace on the card face, with no details disclosure',
    );
    const monospace = await office
      .locator('.font-mono')
      .evaluateAll((nodes) =>
        nodes.map((node) => (node.textContent ?? '').trim()).filter(Boolean),
      );
    expect(monospace, 'no raw engine id on the card face').toEqual([]);
    await noEngineIds(page);
  });

  test('Every number in the dialog is bounded and unit-labelled (rate per acre, acres to one decimal, burned cells as integers, cost in dollars), and the rate defaults to the last used value.', async ({
    page,
  }) => {
    await startFarm(page);
    const action = await openAction(page, 'spray');
    await expect(action.getByRole('spinbutton').first()).toBeVisible();
    test.fail(
      true,
      'gap: the rate is a plain number input with an L/ac hint and no remembered last-used default; worked acres, burned cells and cost are not shown together as bounded labelled values',
    );
    await expect(action.getByText(/worked acres/i)).toBeVisible();
  });

  test('The deal block (cost, cash after, worked acres, projected burn) is visible before Apply, and the dialog ends in a receipt stage with "Do another pass".', async ({
    page,
  }) => {
    await startFarm(page);
    const action = await openAction(page, 'spray');
    await expect(action.getByRole('button', { name: 'Review' })).toBeVisible();
    test.fail(
      true,
      'gap: the dialog has no deal block with cash after, worked acres and projected burn, and its receipt offers "Do another", not "Do another pass"',
    );
    await expect(action.getByText(/cash after/i)).toBeVisible();
    await expect(
      action.getByRole('button', { name: 'Do another pass' }),
    ).toBeVisible();
  });

  test('At 360 px the dialog and the comparison drawer have no horizontal overflow, and axe reports no serious/critical violations with the dialog open. - axe and overflow', async ({
    page,
  }) => {
    await fieldsDesk(page);
    await axeClean(page, { dialog: true });
    await noOverflow360(page, { dialog: true });
  });

  test('At 360 px the dialog and the comparison drawer have no horizontal overflow, and axe reports no serious/critical violations with the dialog open.', async ({
    page,
  }) => {
    await fieldsDesk(page);
    test.fail(
      true,
      'gap: the desk and application controls are size="sm" at 28 px, below the 44 px target the prompt asks of the brush and rate controls, and there is no comparison drawer',
    );
    const short = await page
      .getByRole('dialog')
      .locator('button:visible')
      .evaluateAll((all) =>
        all
          .map((button) => Math.round(button.getBoundingClientRect().height))
          .filter((height) => height > 0 && height < 44),
      );
    expect(short, 'every visible control is at least 44 px').toEqual([]);
  });

  test('A test names the behaviour: a half-field mask at 2x produces a burn receipt whose worked-cell severity matches a whole-field pass at the same total product.', async ({
    page,
  }) => {
    const office = await fieldsDesk(page);
    await expect(office.getByText('Field desk')).toBeVisible();
    test.fail(
      true,
      'gap: no burn receipt publishes worked-cell severity beside a whole-field equivalent, and no half-field mask can be painted from the Field desk',
    );
    await expect(office.getByText(/worked-cell severity/i)).toBeVisible();
  });
});
