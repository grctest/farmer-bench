import type { Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import {
  advanceDay,
  advanceSession,
  createSession,
  openOffice,
  stopSession,
  submitTurn,
} from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../support/probes.ts';

/**
 * Post-harvest DON and sample grade - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the grain store desk with a lot card, the
 * mycotoxin index meter, the sample-grade banner, the bin climate controls and
 * the sale ticket.
 *
 * Analysis (Partially supported): Partially supported. The engine computes the
 * mycotoxin index from bin state, forces sample grade at every outlet, and
 * prices the dockage once on the ticket, and the index reaches the lot passport
 * and market quality detail, but the sale flow never shows it, there is no
 * bin-climate card, and the field DON risk is not carried onto the lot view.
 *
 * Results (prompt_results/agent-environmental-readiness-v2/postharvest-don-mycotoxin-sample-grade-farmer):
 * verdict Partial; findings 1 high, 4 medium, 4 low - F63-1 the sales readout
 * prices the index at a hardcoded 20 C with no handling profile while the
 * grade gate uses the bin temperature and profile, F63-2 no harvest-time grain
 * temperature (20/25 C provisional values disagree), F63-3 the shared gate
 * fails open on a moisture-less hazardous lot, F63-4 whole-field wheat
 * persists no field DON, F63-5 the spot cap omits co-storage contagion.
 */
const prompt = loadPrompt('environmental-prompts/63-postharvest-don-mycotoxin-sample-grade-farmer.md');

/** One engine session for authority checks; always stopped. */
async function engineSession(
  page: Page,
  run: (sessionId: string) => Promise<void>,
): Promise<void> {
  const { sessionId } = await createSession(page.request);
  try {
    await run(sessionId);
  } finally {
    await stopSession(page.request, sessionId);
  }
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('The lot card shows moisture, temperature, wet-holding hours, field DON risk and the index.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Storage');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Storage records')).toBeVisible();
    // The passport is the lot surface that exists: it lists moisture, grade,
    // wet holding and (when above zero) the mycotoxin risk row per lot.
    await expect(office.getByText('Lot passport')).toBeVisible();
    // Results (stage 3): the threshold is one published constant, 50, shared
    // by the readout, the sale gate and the elevator, and the readout already
    // publishes it beside a labelled temperature basis.
    await engineSession(page, async (sessionId) => {
      const status = await submitTurn(page.request, sessionId, [
        { name: 'get_storage_status' },
      ]);
      expect(status.ok, 'the storage authority answers').toBe(true);
      const details = status.results[0]?.details ?? {};
      expect(
        details['mycotoxinSampleGradeThreshold'],
        'the sample-grade threshold is 50',
      ).toBe(50);
      expect(
        details['provisionalGrainTemperatureC'],
        'a lot with no reading is priced at the labelled 25 C provisional',
      ).toBe(25);
      expect(
        String(details['grainTemperatureBasis']),
        'the basis says the grain temperature is never the air temperature',
      ).toContain('never air temperature');
    });
    test.fail(
      true,
      'gap: there is no lot card - the passport lists moisture and wet hours but no grain temperature, no field DON risk band and no mycotoxin index meter with the sample-grade threshold marked; F63-2: a harvested lot has no grain temperature, so the gate prices 20 C while the storage readout and Night pass assume 25 C, and F63-7: no readout publishes donRiskPct beside the index',
    );
    await expect(office.getByText(/field DON/i)).toBeVisible();
    await expect(
      office.getByText(/sample.grade (line|threshold)/i),
    ).toBeVisible();
  });

  test('Crossing the threshold forces sample grade at every outlet, regardless of a caller label.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Saleable lots (0)')).toBeVisible();
    await office.getByRole('button', { name: 'Guided sale' }).click();
    const sale = office.getByRole('region', { name: /^Sell / });
    await expect(sale).toBeVisible();
    await expect(sale.getByText('No saleable lots in storage.')).toBeVisible();
    // Results (stage 4): a caller price label cannot move the settlement -
    // sell_spot refuses caller price args with CALLER_PRICING_IGNORED, so the
    // engine quote (and its grade) is the only price.
    await engineSession(page, async (sessionId) => {
      for (let step = 0; step < 2; step += 1) {
        await advanceSession(page.request, sessionId, 'phase');
      }
      const refused = await submitTurn(page.request, sessionId, [
        { name: 'sell_spot', args: { crop: 'corn', priceCents: 999 } },
      ]);
      expect(refused.ok, 'a caller price label is refused').toBe(false);
      expect(
        refused.results[0]?.details?.['rejectionCode'],
        'the refusal names the ignored caller pricing',
      ).toBe('CALLER_PRICING_IGNORED');
    });
    test.fail(
      true,
      'gap: the sample-grade gate is never shown at an outlet - the sale wizard lists no outlets and the Sale gate banner with its Sample grade block is only reachable from a saleable lot; the Storage desk shows only a "sample grade?" badge; F63-5: the spot sample cap omits the co-storage contagion the shared gate applies',
    );
    await expect(sale.getByText(/docked at every outlet/i)).toBeVisible();
  });

  test('The sale ticket shows the dockage and reaches cash once.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office.getByRole('button', { name: 'Guided sale' }).click();
    const sale = office.getByRole('region', { name: /^Sell / });
    await expect(sale).toBeVisible();
    test.fail(
      true,
      'gap: the guided sale shows one estimated settlement ticket; there is no dockage line for a sample-grade lot and no receipt reconciling the dockage against cash; F63-6: the settlement ticket\'s mycotoxin dockage line has no production caller, so the penalty reaches cash only through the grade',
    );
    await expect(sale.getByText(/dockage/i).first()).toBeVisible();
    await expect(sale.getByText(/index at sale/i)).toBeVisible();
  });

  test('A cool, dry bin counterfactual is visible in the history or comparison.', async ({
    page,
  }) => {
    await startFarm(page, { days: 1 });
    await advanceDay(page);
    const recap = page.getByRole('dialog', { name: 'Season recap' });
    await expect(recap).toBeVisible();
    await expect(
      recap.getByRole('region', { name: 'Weather and environment' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: neither the lot history nor the season recap prices a cool, dry bin against the warm wet one the lot actually had; F63-2: with no harvest-time grain temperature both arms of a cool-vs-warm comparison would default to the same reading, so the counterfactual would measure the aeration action, not the weather',
    );
    await expect(recap.getByText(/cool, dry bin/i)).toBeVisible();
  });

  test('Hardcoded or stale readouts are labelled with their source and time, or shown as unavailable.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Storage');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Storage records')).toBeVisible();
    test.fail(
      true,
      'gap: a lot without a moisture read prints an em dash, with no source, timestamp or unavailable state; F63-2: the same lot is priced at 20 C by the sale gate but 25 C by the storage readout, and F63-7: the index inputs (DON, temperature, coefficient source) are not published beside it',
    );
    await expect(
      office.getByText(/moisture not read|as of day \d+/i).first(),
    ).toBeVisible();
  });

  test('No raw tool name, JSON or outlet id appears on the sale surface; the outlet is a picker showing name, distance and capacity.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office.getByRole('button', { name: 'Guided sale' }).click();
    const sale = office.getByRole('region', { name: /^Sell / });
    await expect(sale).toBeVisible();
    test.fail(
      true,
      'gap: there is no outlet picker at all - the sale channel is a button list and counterparties print raw ids such as CP-1',
    );
    await expect(sale.getByRole('combobox', { name: /outlet/i })).toBeVisible();
    await expect(
      sale.getByText(/no sample-grain capacity today/i),
    ).toBeVisible();
  });

  test('The target moisture and temperature are bounded, unit-labelled and defaulted; the fan cost updates as they change.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Storage');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Storage records')).toBeVisible();
    await expect(
      office.getByText('Quick actions', { exact: true }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no bin climate dialog with target moisture and temperature inputs, their bounds, units or a live fan cost; F63-2: aeration is the only writer of grain temperature, and its persisted equilibrium target is the only climate metadata the lot carries',
    );
    await expect(
      office.getByLabel(/target (moisture|temperature)/i),
    ).toBeVisible();
    await expect(office.getByText(/fan equilibrium/i)).toBeVisible();
  });

  test('The sale preview shows grade, dockage and net beside the best alternative before Confirm, and the receipt repeats them with the index at sale.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office.getByRole('button', { name: 'Guided sale' }).click();
    const sale = office.getByRole('region', { name: /^Sell / });
    await expect(sale).toBeVisible();
    test.fail(
      true,
      'gap: the guided sale previews one channel with a price ladder; no grade, dockage, index or alternative-outlet comparison is shown, and there is no receipt; F63-1: the sales readout computes the index at a hardcoded 20 C without the catalog profile, so the number shown would not even match the profile-aware grade beside it',
    );
    await expect(sale.getByText(/best alternative/i)).toBeVisible();
    await expect(sale.getByText(/index at sale/i)).toBeVisible();
  });

  test('The index is labelled an estimate everywhere it appears with its inputs and read time; a missing sensor read is not shown as zero.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Storage');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Storage records')).toBeVisible();
    test.fail(
      true,
      'gap: where a mycotoxin index appears at all it is a bare number in the lot passport, with no estimate label, inputs or sensor read time; F63-7: donRiskPct, grainTemperatureC and the coefficient source are not published beside the index',
    );
    await expect(
      office.getByText(/mycotoxin index .*estimate|estimate .*mycotoxin/i),
    ).toBeVisible();
    await expect(office.getByText(/as of day \d+/i)).toBeVisible();
  });

  test('At 360 px the meter and outlet comparison do not overflow horizontally, targets are 44 px, and axe is clean with the sale dialog open. - overflow', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office.getByRole('button', { name: 'Guided sale' }).click();
    await expect(office.getByRole('region', { name: /^Sell / })).toBeVisible();
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
  });

  test('At 360 px the meter and outlet comparison do not overflow horizontally, targets are 44 px, and axe is clean with the sale dialog open. - targets', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office.getByRole('button', { name: 'Guided sale' }).click();
    const sale = office.getByRole('region', { name: /^Sell / });
    await expect(sale).toBeVisible();
    test.fail(
      true,
      'gap: the shared button size is h-8 (32 px), below the 44 px touch target, and the index meter and outlet comparison do not exist to measure',
    );
    const shortTargets = await sale.locator('button:visible').evaluateAll(
      (buttons) =>
        buttons
          .map((button) => Math.round(button.getBoundingClientRect().height))
          .filter((height) => height > 0 && height < 44),
    );
    expect(shortTargets, 'every action target is at least 44 px tall').toEqual(
      [],
    );
    await expect(sale.getByText(/mycotoxin index/i)).toBeVisible();
  });

  test('A test names the behaviour: a lot over the threshold is sample grade at every outlet and the dockage reaches cash exactly once.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Storage');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Storage records')).toBeVisible();
    test.fail(
      true,
      'gap: the sample-grade gate and the once-only dockage are engine behaviour with no player surface - no banner, outlet comparison or settlement receipt shows them to a student; the gate itself is real and shared at every grain outlet (stage 4), but F63-5 lets the spot cap disagree with it on co-storage contagion and F63-6 leaves the ticket dockage line uncalled',
    );
    await expect(office.getByText(/docked at every outlet/i)).toBeVisible();
  });
});
