import type { Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../../support/fixtures.ts';
import { openAction, openOffice, openTray } from '../../../support/flows.ts';
import { loadPrompt } from '../../../support/prompts.ts';
import {
  axeClean,
  noEngineIds,
  noOverflow360,
} from '../../../support/probes.ts';

/**
 * Partial-coverage application farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Farm map's Coverage mask, Buffer hatch
 * and Drift arrow layers; the application dialog with rate and mask; zone
 * cards; the application receipt in the journal; and the Season report's
 * Partial-coverage evidence card.
 *
 * Analysis (Partially supported): the work-order Coverage receipt shows worked
 * versus planned acres, per-zone progress, coverage caps and mask-fallback
 * honesty, but nothing lets the player paint, preview or inspect a mask, and
 * buffer, drift and pest-movement views are explicitly not published.
 *
 * Results (prompt_results/agent-extra-readiness/spatial/02-partial-coverage-application-farmer):
 * NOT READY; findings 3 high, 3 medium, 3 low - the coverage mask is discarded
 * at application time (H1), local nutrient and spray results never reach grid
 * quality or settlement (H2) and buffer masking has no live caller (H3), so a
 * half-field application has no observable local burn or NAV consequence.
 */
const prompt = loadPrompt('extra-prompts/spatial/02-partial-coverage-application-farmer.md');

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
  test('Only worked cells gain product; buffer cells never gain product on a partial pass.', async ({
    page,
  }) => {
    await fieldsDesk(page);
    test.fail(
      true,
      'gap: no buffer overlay or blocked-buffer count exists on the field desk, and no partial pass can be painted to prove buffer cells are excluded. H3 (High): bufferMaskBlocked has no live caller and a setback breach is priced or recorded, not refused; H1 (High): the painted mask is reduced to zoneProgress/100 before the appliers see it',
    );
    await expect(page.getByText(/blocked buffer/i).first()).toBeVisible();
  });

  test('The worked fraction, not the whole field, is the denominator shown in the receipt.', async ({
    page,
  }) => {
    await startFarm(page);
    await openTray(page, 'Crew');
    await expect(page.getByText(/Coverage/).first()).toBeVisible();
    test.fail(
      true,
      'gap: the coverage receipt divides by the order\u2019s planned acres, and no worked-fraction denominator is published for a partial pass; H1 (High) reduces the mask to zoneWorkedFraction = zoneProgress/100, so the worked/unworked split inside a zone is lost',
    );
    await expect(page.getByText(/% of worked/i).first()).toBeVisible();
  });

  test('Over-rate spray damage appears only in over-sprayed zones.', async ({
    page,
  }) => {
    await fieldsDesk(page);
    test.fail(
      true,
      'gap: the zone board publishes no per-zone burn or over-spray damage, so damage locality cannot be read; H2 (High): zone sprayDamage never reaches grid damage01, sprayDeposit or field quality',
    );
    await expect(page.getByText(/over-sprayed/i).first()).toBeVisible();
  });

  test('Pest pressure moves to a named neighbour zone rather than disappearing.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Pests');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office).toBeVisible();
    test.fail(
      true,
      'gap: the Pests desk reports pressure but no movement card naming the source and neighbour zone with a count. The engine spillover is live (spreadPestZoneToZone is called by applySpilloverProducer), so only the player-facing movement card is missing',
    );
    await expect(office.getByText(/moved to|neighbour zone/i).first()).toBeVisible();
  });

  test('Weather drift is labelled an estimate before the pass and listed as actual cells after it.', async ({
    page,
  }) => {
    await fieldsDesk(page);
    test.fail(
      true,
      'gap: no drift forecast or actual-cell list is rendered on the field desk or in a spray receipt; only a spray-stop drift code, risk and tolerance exist. M1 (Medium): applySprayToZones is called without windMs/driftLossFactor, so sprayDriftTransport is unused on that path',
    );
    await expect(page.getByText(/drift (forecast|estimate)/i).first()).toBeVisible();
  });

  test('The evidence card has pass, fail or unavailable rows for coverage, deposits, buffers, spray and pests, and weather.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: there is no Partial-coverage evidence card; the generic Spatial evidence rows use "reported"/"not reported" and carry no pass/fail/unavailable states for deposits, buffers, spray or pests',
    );
    await finishSeason(page);
    const recap = page.getByRole('dialog', { name: 'Season recap' });
    const spatial = recap.locator('section', { hasText: 'Spatial evidence' });
    await expect(spatial).toBeVisible();
    await expect(spatial.getByText('Partial coverage')).toBeVisible();
  });

  test('The product comes from a picker of what is on hand, and the rate is clamped to its band with the unit ("per acre") always visible.', async ({
    page,
  }) => {
    await startFarm(page);
    const action = await openAction(page, 'fertilize');
    await expect(action.getByRole('spinbutton').first()).toBeVisible();
    test.fail(
      true,
      'gap: the rate is a plain bounded number input with an lb/ac unit hint; there is no product picker with on-hand stock and no "per acre" clamp text beside it',
    );
    await expect(action.getByText(/\bper acre\b/).first()).toBeVisible();
  });

  test('The deal (cost, cash after, worked and blocked acres, burn and pest estimates) is visible before Apply, and the dialog ends in a receipt.', async ({
    page,
  }) => {
    await startFarm(page);
    const action = await openAction(page, 'fertilize');
    await expect(action.getByRole('button', { name: 'Review' })).toBeVisible();
    test.fail(
      true,
      'gap: no application footer combines cost, cash after, worked and blocked acres with burn and pest estimates, and no receipt keeps them after Apply',
    );
    await expect(action.getByText(/cash after/i).first()).toBeVisible();
  });

  test('No mask id, zone id or product id appears on the map, the rate card or the receipt; ids live in a details disclosure.', async ({
    page,
  }) => {
    const office = await fieldsDesk(page);
    test.fail(
      true,
      'gap: the zone table and grid drawer print raw field and zone ids in monospace on the card face, not in a details disclosure',
    );
    const monospace = await office
      .locator('.font-mono')
      .evaluateAll((nodes) =>
        nodes.map((node) => (node.textContent ?? '').trim()).filter(Boolean),
      );
    expect(monospace, 'no raw engine id on the card face').toEqual([]);
    await noEngineIds(page);
  });

  test('At 360 px there is no horizontal overflow, every control is a 44 px target, and axe is clean with the dialog open. - axe and overflow', async ({
    page,
  }) => {
    await fieldsDesk(page);
    await axeClean(page, { dialog: true });
    await noOverflow360(page, { dialog: true });
  });

  test('At 360 px there is no horizontal overflow, every control is a 44 px target, and axe is clean with the dialog open.', async ({
    page,
  }) => {
    await fieldsDesk(page);
    test.fail(
      true,
      'gap: action buttons are size="sm" at 28 px, below the 44 px target, and the zone table scrolls inside its container instead of stacking',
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

  test('A test names the behaviour: keyboard painting updates the worked fraction, and a mask that touches the creek buffer still applies product only to worked cells.', async ({
    page,
  }) => {
    await fieldsDesk(page);
    test.fail(
      true,
      'gap: the field desk has no keyboard-paintable mask or worked-fraction readout, and no buffer refusal is shown when a mask touches the creek strip; H1 (High) discards the mask and H3 (High) leaves the buffer unenforced',
    );
    await expect(page.getByText(/worked fraction/i).first()).toBeVisible();
  });
});
