// scan_hy.js — Start from page 1
const puppeteer = require('puppeteer-core');
const fs = require('fs');

// ─── CONFIG ──────────────────────────────────────────────────
const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const SCRIBD_URL = 'https://ru.scribd.com/document/451331565/Russian-Language-in-25-lessons?language_settings_changed=%D0%A0%D1%83%D1%81%D1%81%D0%BA%D0%B8%D0%B9';

const START_PAGE = 64;        // ← 1-indexed: 61-րդ էջից սկսիր
const END_PAGE = null;         // null = մինչև վերջ, կամ թիվ
const WAIT_AFTER_LOAD = 15000; // 15s for login + full load
const SCROLL_DELAY = 800;      // ms per page (ավելի դանդաղ = ավելի ապահով)
const AUTO_SAVE_EVERY = 10;    // ամեն 10 էջից պահիր
// ─────────────────────────────────────────────────────────────

(async () => {
  console.log('🚀 Launching Chrome...');
  
  const browser = await puppeteer.launch({
    executablePath: CHROME_PATH,
    headless: false,
    defaultViewport: { width: 1400, height: 1000 },
    args: ['--start-maximized', '--no-sandbox']
  });
  
  const page = await browser.newPage();
  
  console.log(`📖 Navigating to Scribd...`);
  console.log(`   ⚠️  Մուտք գործիր այս 15 վայրկյանի ընթացքում, եթե login է պահանջում`);

  await page.goto(SCRIBD_URL, {
    waitUntil: 'networkidle2',
    timeout: 120000
  });
  
  console.log(`⏳ Սպասում ենք ${WAIT_AFTER_LOAD/1000}s...`);
  await new Promise(r => setTimeout(r, WAIT_AFTER_LOAD));
  
  // ─── Scroll to bottom first (trigger all lazy loads) ───
  console.log('📜 Նախ scroll-ենք մինչև վերջ...');
  await page.evaluate(async () => {
    await new Promise((resolve) => {
      let totalHeight = 0;
      const distance = 500;
      const timer = setInterval(() => {
        window.scrollBy(0, distance);
        totalHeight += distance;
        if (totalHeight >= document.body.scrollHeight) {
          clearInterval(timer);
          resolve();
        }
      }, 150);
    });
  });
  await new Promise(r => setTimeout(r, 3000));
  console.log('✅ Scroll ավարտված');
  
  // Count pages
  const pageCount = await page.evaluate(() => {
    return document.querySelectorAll('.outer_page, [class*="page_container"], .page').length;
  });
  
  console.log(`\n📄 Գտնվեց ${pageCount} էջ ընդհանուր`);
  
  if (pageCount === 0) {
    console.error('❌ Էջեր չգտնվեցին։ Բացիր browser-ը և ստուգիր որ փաստաթուղթը բացված է։');
    console.log('⏳ Սպասում ենք 60 վայրկյան (ձեռքով ստուգելու համար)...');
    await new Promise(r => setTimeout(r, 60000));
    await browser.close();
    return;
  }
  
  // Calculate range
  const startIndex = Math.max(0, START_PAGE - 1);
  const endIndex = END_PAGE ? Math.min(END_PAGE, pageCount) : pageCount;
  
  console.log(`\n🎯 Սկանավորում եմ Էջ ${START_PAGE}-ից մինչև Էջ ${endIndex}`);
  console.log(`   (${endIndex - startIndex} էջ)\n`);
  
  const filename = `armenian-handbook-from${START_PAGE}-${Date.now()}.txt`;
  const allText = [];
  let blockedPages = [];
  
  for (let i = startIndex; i < endIndex; i++) {
    try {
      const result = await page.evaluate((idx) => {
        const pages = document.querySelectorAll('.outer_page, [class*="page_container"], .page');
        const page = pages[idx];
        if (!page) return { text: null, error: 'page not found' };
        
        page.scrollIntoView({ behavior: 'instant', block: 'center' });
        
        // Make visible
        page.style.visibility = 'visible';
        page.style.opacity = '1';
        page.classList.remove('not_visible', 'blurred');
        
        // Try to detect paywall
        const hasPaywall = page.querySelector('[class*="paywall"], [class*="unlock"], [class*="promo"]');
        if (hasPaywall) {
          return { text: null, error: 'paywall detected' };
        }
        
        // Check for blur overlay
        const blurOverlay = page.querySelector('[class*="blur"]:not(.text_layer)');
        if (blurOverlay) {
          blurOverlay.style.display = 'none';
        }
        
        const tl = page.querySelector('.text_layer');
        const raw = tl ? (tl.innerText || tl.textContent) : (page.innerText || page.textContent);
        const cleaned = (raw || '').replace(/\s+/g, ' ').trim();
        
        return { text: cleaned, error: null };
      }, i);
      
      if (result.text && result.text.length > 30) {
        allText.push(`--- Էջ ${i+1} ---\n${result.text}\n`);
        console.log(`✅ Էջ ${i+1}/${pageCount} (${result.text.length} նիշ)`);
      } else if (result.error) {
        console.log(`🚫 Էջ ${i+1}/${pageCount} — ${result.error}`);
        blockedPages.push(i + 1);
      } else {
        console.log(`⚠️ Էջ ${i+1}/${pageCount} — դատարկ կամ շատ կարճ (${result.text?.length || 0} նիշ)`);
        blockedPages.push(i + 1);
      }
      
      // Auto-save every N pages
      if (allText.length > 0 && (i + 1) % AUTO_SAVE_EVERY === 0) {
        fs.writeFileSync(filename, allText.join('\n'), 'utf8');
        console.log(`   💾 Auto-saved (${allText.length} էջ)`);
      }
      
    } catch (err) {
      console.error(`❌ Էջ ${i+1}/${pageCount}: ${err.message}`);
      blockedPages.push(i + 1);
    }
    
    await new Promise(r => setTimeout(r, SCROLL_DELAY));
  }
  
  // Final save
  fs.writeFileSync(filename, allText.join('\n'), 'utf8');
  
  const stats = fs.statSync(filename);
  console.log(`\n═══════════════════════════════════════`);
  console.log(`🎉 Սկանավորումն ավարտված է!`);
  console.log(`📁 Ֆայլ: ${filename}`);
  console.log(`📊 Չափ: ${(stats.size / 1024).toFixed(1)} KB`);
  console.log(`📄 Սկանավորված էջեր: ${allText.length}`);
  
  if (blockedPages.length > 0) {
    console.log(`\n🚫 Արգելափակված/դատարկ էջեր (${blockedPages.length}):`);
    console.log(`   ${blockedPages.slice(0, 20).join(', ')}${blockedPages.length > 20 ? '...' : ''}`);
    console.log(`\n💡 Եթե այս էջերը շատ են → Scribd-ը արգելափակում է: Փորձիր:`);
    console.log(`   1. Upload trick (1 PDF upload → 24h access)`);
    console.log(`   2. Scribd trial`);
    console.log(`   3. Duke email`);
  }
  
  console.log(`═══════════════════════════════════════`);
  
  console.log(`\n⏳ Սպասում ենք 60 վայրկյան մինչև browser-ը փակելը...`);
  console.log(`   (Կարող ես ստուգել արդյունքը)`);
  await new Promise(r => setTimeout(r, 60000));
  
  await browser.close();
})();