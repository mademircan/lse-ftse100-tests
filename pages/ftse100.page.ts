import { Page, expect } from '@playwright/test';

import { acceptCookies } from '../utils/helpers';

export interface Constituent {
  name: string;
  changePct: number;
}

export interface ConstituentMarketCapRaw {
  name: string;
  marketCap: string;
}

export class FTSE100Page {
  readonly page: Page;

  constructor(page: Page) {
    this.page = page;
  }

  async navigateToFTSE100() {
    await this.page.goto("/", { waitUntil: 'domcontentloaded' });
    await acceptCookies(this.page);
    await expect(this.page.locator('body')).toBeVisible();
  }

  async gotoConstituents() {
    await this.page.goto('/indices/ftse-100/constituents', { waitUntil: 'domcontentloaded' });
    await acceptCookies(this.page);
    await expect(this.page.locator('table')).toBeVisible();
  }

  async gotoSummary() {
    await this.page.goto('/indices/ftse-100', { waitUntil: 'domcontentloaded' });
    await acceptCookies(this.page);
    await expect(this.page.locator('span.ticker-label.bold-font-weight')).toBeVisible();
  }

  async sortByHighestLowest() {
    const sortHeader = this.page.locator('th span:has-text("Change %")');
    await sortHeader.click();

    const highestLowest = this.page.getByRole('listitem').filter({ hasText: 'Highest – lowest' }).locator('div');
    await highestLowest.click();
  }

  async sortByLowestHighest() {
    const sortHeader = this.page.locator('th span:has-text("Change %")');
    await sortHeader.click();

    const lowestHighest = this.page.getByRole('listitem').filter({ hasText: 'Lowest – highest' }).locator('div');
    await lowestHighest.click();

    await this.page.waitForTimeout(2000);
  }
  
    async getConstituents(): Promise<Constituent[]> {
    const names = await this.page
      .locator('td.clickable.instrument-name.gtm-trackable.td-with-link')
      .allTextContents();

    const changes = await this.page.locator(
      'td.instrument-percentualchange.hide-on-landscape.gtm-trackable'
    ).allTextContents();

    let constituents: Constituent[] = names.map((name, i) => {
      const raw = changes[i] ?? '0';
      const pct = parseFloat(raw.replace('%', '').trim());
      return { name: name.trim(), changePct: pct };
    });

    return constituents.slice(0, 10);
  }

 async sortMarketCapDescending() {
    const header = this.page.locator('th span:has-text("Market cap (m)")');
    await header.click();

    const highestOption = this.page.getByRole('listitem').filter({ hasText: 'Highest – lowest' }).locator('div');
    await highestOption.click();

    await this.page.waitForTimeout(2000);
  }

    async getAllLargeCapsRaw(minMarketCap = 7): Promise<ConstituentMarketCapRaw[]> {
      const results: ConstituentMarketCapRaw[] = [];

      for (let pageIndex = 1; pageIndex <= 5; pageIndex++) {
        const rows = this.page.locator('table tbody tr');
        const rowCount = await rows.count();

        for (let i = 0; i < rowCount; i++) {
          const name = (await rows.nth(i).locator('td.clickable.instrument-name.gtm-trackable.td-with-link').textContent())?.trim() ?? 'N/A';
          const rawCap = (await rows.nth(i).locator('td.instrument-marketcapitalization.hide-on-landscape').textContent())?.trim() ?? '';

          const numCap = parseFloat(rawCap.replace(/,/g, ''));

          if (numCap > minMarketCap) {
            results.push({ name, marketCap: rawCap });
          }
        }

        if (pageIndex < 5) {
          const nextPageBtn = this.page.locator(`a.page-number[href*="page=${pageIndex + 1}"]`);
          await nextPageBtn.click();
          await this.page.waitForTimeout(1500);
        }
      }

      return results;
    }  
    
    async filterLastNYears(yearsAgo = 3) {
      const today = new Date();
      const startYear = today.getFullYear() - yearsAgo;

      const startYearInput = this.page.locator('div.cnt-year input[aria-label="Year in from date"]');
      await startYearInput.fill(String(startYear));

      await startYearInput.press('Enter');

      await this.page.waitForTimeout(1500);
    }

  async getLowestAverageMonthFromChart(): Promise<{ month: string; avgValue: number }> {
    const points = this.page.locator('path.highcharts-point');
    const count = await points.count();

    const monthValuesMap = new Map<string, number[]>();

    for (let i = 0; i < count; i++) {
      const point = points.nth(i);
      const label = await point.getAttribute('aria-label');
      if (!label) continue;

      const match = label.match(/Price of base ric is ([\d,\.]+) (.+)/);
      if (!match) continue;

      const valueStr = match[1].replace(/,/g, '');
      const dateStr = match[2];

      const value = parseFloat(valueStr);
      const date = new Date(dateStr);

      const key = `${date.getFullYear()}-${date.getMonth() + 1}`;
      if (!monthValuesMap.has(key)) monthValuesMap.set(key, []);
      monthValuesMap.get(key)!.push(value);
    }

    const monthlyAverages: { month: string; avg: number }[] = [];
    for (const [month, values] of monthValuesMap.entries()) {
      const sum = values.reduce((a, b) => a + b, 0);
      monthlyAverages.push({ month, avg: sum / values.length });
    }

    const lowest = monthlyAverages.reduce((prev, curr) => (curr.avg < prev.avg ? curr : prev));

    return { month: lowest.month, avgValue: lowest.avg };
  }
  
}