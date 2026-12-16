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
 * One-metre-grid farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): season setup's "Map detail: 1 m / 5 m /
 * 10 m" choice, the field map's zoom readout, the coverage brush's cap meter,
 * the "Coverage simplified" banner and the Season report's Grid evidence card.
 *
 * Analysis (Partially supported): the Grid telemetry drawer publishes cell size
 * (requested versus allocated), geometry, chunks, LOD state, memory estimate,
 * zone strips, checksum and the day-close receipt, but there is no map-detail
 * selector, no coverage brush with a cap meter, no tick count for the season
 * and no in-dialog simplification receipt.
 *
 * Results (prompt_results/agent-extra-readiness/spatial/04-one-metre-grid-farmer):
 * PARTIAL; findings 1 high, 2 medium, 3 low - the 1 m grid is the default and
 * is allocated and ticked every phase (GRID_TICKS_PER_YEAR = 1,460), but at
 * 1 m a field over ~24.7 acres exceeds WORK_ORDER_MASK_CELL_CAP = 100,000 and
 * falls back to permille bands (H1), the cap is checked against a synthetic
 * square rather than field geometry (M1) and spatial.gridEnabled/zonesEnabled
 * are inert (M2).
 */
const prompt = loadPrompt('extra-prompts/spatial/04-one-metre-grid-farmer.md');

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
  test('A 1 m field shows the expected cell count, and a cell keeps its identity after zoom and layer changes.', async ({
    page,
  }) => {
    const office = await fieldsDesk(page);
    // The opening fields publish their requested 1 m geometry: rows x columns.
    await expect(office.getByText(/geometry:/).first()).toBeVisible();
    await expect(office.getByText(/\d+ × \d+ cells/).first()).toBeVisible();
    await expect(office.getByText(/requested \d+ m/).first()).toBeVisible();
    test.fail(
      true,
      'gap: the grid drawer has no zoom or layer switch to test cell identity across, and cell identity is only implied by numeric cell indexes. The engine addressing is deterministic (cellRngIndex = offset * 256 + salt over frozen geometry, CHUNK_CELLS = 64), but no stable sample cell is published for the player to check',
    );
    await expect(office.getByText(/same cell/i).first()).toBeVisible();
  });

  test('The season advances the grid once per phase, and the report compares the tick count with 1,460.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: the season report has no tick count and never compares it with the 1,460 ticks of a 365-day, four-phase season; the engine constant is GRID_TICKS_PER_YEAR = TICKS_PER_CROP_YEAR = 1,460 and the agronomy system ticks the grid once per phase',
    );
    await finishSeason(page);
    const recap = page.getByRole('dialog', { name: 'Season recap' });
    const spatial = recap.locator('section', { hasText: 'Spatial evidence' });
    await expect(spatial).toBeVisible();
    await expect(recap.getByText(/1,460/)).toBeVisible();
  });

  test('Exceeding the mask cap produces a visible, logged simplification, never null coverage shown as full.', async ({
    page,
  }) => {
    await fieldsDesk(page);
    test.fail(
      true,
      'gap: the coverage brush has no cap meter and no seeded pass exceeds the cap; a simplification note only renders from engine-published cap state. H1 (High): at 1 m most fields exceed WORK_ORDER_MASK_CELL_CAP = 100,000, so the fallback is logged to the live effect stream yet the 1 m mask truth is only nominal',
    );
    await expect(page.getByText(/Coverage simplified/)).toBeVisible();
  });

  test('Coverage that cannot be built is not applied.', async ({ page }) => {
    await startFarm(page);
    const action = await openAction(page, 'spray');
    await expect(action.getByRole('button', { name: 'Review' })).toBeVisible();
    test.fail(
      true,
      'gap: no action dialog carries a "Coverage unavailable" state or disables Apply on it; coverage failure is only a journal code after the call',
    );
    await expect(
      page.getByRole('button', { name: /Coverage unavailable/ }),
    ).toBeVisible();
  });

  test('Map detail is gated by ruleset with a visible reason.', async ({
    page,
  }) => {
    const office = await fieldsDesk(page);
    await expect(office.getByText(/requested \d+ m/).first()).toBeVisible();
    test.fail(
      true,
      'gap: the app runs the single realism ruleset, so no ruleset gate or reason is displayed for map detail; M2 (Medium): spatial.gridEnabled/zonesEnabled are validated but have no consumer, and gridTickEnabled ignores them',
    );
    await expect(office.getByText(/available in .* seasons only/)).toBeVisible();
  });

  test('Evidence rows for geometry, allocation, cadence, cap and settlement are pass, fail or unavailable.', async ({
    page,
  }) => {
    await finishSeason(page);
    const recap = page.getByRole('dialog', { name: 'Season recap' });
    const spatial = recap.locator('section', { hasText: 'Spatial evidence' });
    await expect(spatial.getByText('Zone strips')).toBeVisible();
    await expect(spatial.getByText('Layer inventory')).toBeVisible();
    test.fail(
      true,
      'gap: evidence rows carry "reported"/"not reported" values, not pass/fail/unavailable, and there is no dedicated geometry, cadence, cap or settlement row',
    );
    await expect(spatial.getByText(/^(pass|fail|unavailable)$/).first()).toBeVisible();
  });

  test('Map detail is a bounded, labelled choice (1 m / 5 m / 10 m) with the current rung, cell count and a remembered default; no free-text cell size.', async ({
    page,
  }) => {
    await fieldsDesk(page);
    test.fail(
      true,
      'gap: map detail is only a caption on the LOD ladder; there is no labelled 1/5/10 m selector with a current rung and remembered default',
    );
    await expect(
      page.getByRole('combobox', { name: /map detail/i }),
    ).toBeVisible();
  });

  test('The deal (cells, cap, simplification, cost) is visible before Apply, and a simplified pass ends in a receipt that says "simplified" in words.', async ({
    page,
  }) => {
    await startFarm(page);
    const action = await openAction(page, 'spray');
    await expect(action.getByRole('button', { name: 'Review' })).toBeVisible();
    test.fail(
      true,
      'gap: no Apply footer shows cells, cap, simplification and cost together, and no in-dialog simplified receipt exists; M1 (Medium): the cap is decided on a synthetic square grid (side = sqrt(acres x 4046.86)) rather than the field geometry, so the meter and the receipt can disagree with the real field',
    );
    await expect(action.getByText(/simplified coverage/i)).toBeVisible();
  });

  test('No chunk id, layer id or raw cap field name appears on the player surface; the logged reason is a sentence with ids in a details disclosure.', async ({
    page,
  }) => {
    const office = await fieldsDesk(page);
    test.fail(
      true,
      'gap: the grid drawer lists engine layer names in monospace and raw field ids on the card face; the cap reason is not a sentence with ids tucked into a disclosure',
    );
    const monospace = await office
      .locator('.font-mono')
      .evaluateAll((nodes) =>
        nodes.map((node) => (node.textContent ?? '').trim()).filter(Boolean),
      );
    expect(monospace, 'no raw engine id on the card face').toEqual([]);
    await noEngineIds(page);
  });

  test('At 360 px there is no horizontal overflow, the paint controls are 44 px targets, and axe is clean with the brush open. - axe and overflow', async ({
    page,
  }) => {
    await fieldsDesk(page);
    await axeClean(page, { dialog: true });
    await noOverflow360(page, { dialog: true });
  });

  test('At 360 px there is no horizontal overflow, the paint controls are 44 px targets, and axe is clean with the brush open.', async ({
    page,
  }) => {
    await fieldsDesk(page);
    test.fail(
      true,
      'gap: paint controls are size="sm" at 28 px, below the 44 px target, and there is no brush to open',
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

  test('A test names the behaviour: painting past the cap yields a simplified receipt whose worked percentage equals the drawn mask, never "full cover".', async ({
    page,
  }) => {
    await fieldsDesk(page);
    test.fail(
      true,
      'gap: no cap meter or painter exists in the guided UI, so a past-cap pass cannot be drawn or receipted',
    );
    await expect(page.getByText(/72% worked/)).toBeVisible();
    await expect(page.getByText(/full cover/i)).toHaveCount(0);
  });
});
