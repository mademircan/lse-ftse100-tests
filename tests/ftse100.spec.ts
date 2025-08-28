import { test, expect } from '@playwright/test';
import { FTSE100Page } from '../pages/ftse100.page';

test.describe('FTSE 100 Data Extraction', () => {
    test('Navigate to the London Stock Exchange website', async ({ page }) => {
        const ftsePage = new FTSE100Page(page);
        await ftsePage.navigateToFTSE100();
    })

    test('Top 10 FTSE 100 constituents with highest % change', async ({ page }) => {
        const ftsePage = new FTSE100Page(page);
        await ftsePage.gotoConstituents(); 

        await ftsePage.sortByHighestLowest();

        const top10 = await ftsePage.getConstituents();

        console.table(top10);

        expect(top10).toHaveLength(10);

        for (const c of top10) {
            expect(c.name).not.toBe('');
            expect(Number.isFinite(c.changePct)).toBeTruthy();
        }

    });

    test('Top 10 constituents with lowest % change', async ({ page }) => {
        const ftsePage = new FTSE100Page(page);
        await ftsePage.gotoConstituents();
        
        await ftsePage.sortByLowestHighest();

        const bottom10 = await ftsePage.getConstituents();

        console.table(bottom10);

        expect(bottom10).toHaveLength(10);

        for (const c of bottom10) {
            expect(c.name).not.toBe('');
            expect(Number.isFinite(c.changePct)).toBeTruthy();
        }
    });

    test('All constituents where Market Cap > 7 million', async ({ page }) => {
        const ftsePage = new FTSE100Page(page);
        await ftsePage.gotoConstituents();

        await ftsePage.sortMarketCapDescending();

        const largeCaps = await ftsePage.getAllLargeCapsRaw(7);

        console.table(largeCaps);

        expect(largeCaps.length).toBeGreaterThan(0);
        expect(largeCaps.every(c => parseFloat(c.marketCap.replace(/,/g, '')) > 7)).toBeTruthy();

    });

    test('Lowest average index month over the past 3 years', async ({ page }) => {
        const ftsePage = new FTSE100Page(page);
        await ftsePage.gotoSummary();

        await ftsePage.filterLastNYears(3);

        const lowestMonth = await ftsePage.getLowestAverageMonthFromChart();

        console.log('Month with lowest average index value:', lowestMonth.month, 'Average:', lowestMonth.avgValue);

        expect(lowestMonth.avgValue).toBeGreaterThan(0);



    });
});
