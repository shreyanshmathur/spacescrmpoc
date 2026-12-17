/* global NLU_PARSER */
'use strict';

const NLU_PARSER = (() => {
  const INTENTS = [
    { id:'STORE_PERF',      patterns:[/which stores.*sell|stores.*best|top stores|store performance|stores.*revenue|stores.*selling/i] },
    { id:'SKU_AVAIL',       patterns:[/replenish|restock|made.*available|availability|out.?of.?stock|stockout|understocked/i] },
    { id:'DIAGNOSE',        patterns:[/why.*down|decline|why.*drop|underperform|what.*happen|diagnose/i] },
    { id:'SLOW_MOVERS',     patterns:[/slow.?mov|overstock|excess.*inventory|not selling|dead stock/i] },
    { id:'PROMO_IMPACT',    patterns:[/promo|promotion|discount.*margin|sale.*hurt|campaign impact/i] },
    { id:'OPPORTUNITY',     patterns:[/opportunit|profit uplift|top.*opportunit|revenue.*improve|best bet/i] },
    { id:'FORECAST',        patterns:[/forecast|predict|expect|project|next.*week|future demand/i] },
    { id:'COMPARE',         patterns:[/compare|vs\.?|versus|against|last month|prior period|year.?over.?year|wow|mom|yoy/i] },
    { id:'CATEGORY_PERF',   patterns:[/categor|department|which.*categor|bath|bed|mattress|rug|gifting|cushion/i] },
    { id:'INVENTORY',       patterns:[/inventory|stock level|weeks of supply|wos|stock cover|in-?stock/i] },
    { id:'RECOMMENDATION',  patterns:[/recommend|suggest|should.*do|action|what.*do|advise|act on|priorit|focus on|top.*things|to.?do|next steps?/i] },
    { id:'MARGIN',          patterns:[/margin|profit|contribution|cost/i] },
    { id:'OVERVIEW',        patterns:[/overview|summary|dashboard|total|overall|big picture/i] },
  ];

  const CATEGORIES = {
    Bath:['bath','towel','bathrobe','bath mat','bathroom'],
    Bed: ['bed','bedsheet','linen','duvet','comforter','pillow','mattress'],
    Mattress:['mattress','ortho','foam','spring'],
    Rugs:['rug','carpet','runner','dhurrie'],
    Gifting:['gift','hamper','present','occasion'],
    'Cushions & Throws':['cushion','throw','blanket','pillow cover'],
  };

  const CITIES = ['mumbai','delhi','bengaluru','bangalore','pune','hyderabad','chennai'];
  const REGIONS = { west:['mumbai','pune'], north:['delhi'], south:['bengaluru','bangalore','hyderabad','chennai'] };

  const PERIODS = {
    'this month':   'month',
    'this quarter': 'quarter',
    'last month':   'l1m',
    'last 3 months':'l3m',
    'last 6 months':'l6m',
    'last year':    'l12m',
    'year to date': 'ytd',
    'ytd':          'ytd',
    'this year':    'ytd',
  };

  function parse(text) {
    const t = text.toLowerCase().trim();

    // Intent
    const matchedIntents = [];
    for (const intent of INTENTS) {
      if (intent.patterns.some(p => p.test(t))) matchedIntents.push(intent.id);
    }

    // Category entities
    const catEntities = [];
    for (const [cat, words] of Object.entries(CATEGORIES)) {
      if (words.some(w => t.includes(w))) catEntities.push(cat);
    }

    // City entities
    const cityEntities = CITIES.filter(c => t.includes(c)).map(c =>
      c === 'bangalore' ? 'Bengaluru' :
      c.charAt(0).toUpperCase() + c.slice(1)
    );

    // Region entities
    let regionEntity = null;
    for (const [region, cs] of Object.entries(REGIONS)) {
      if (cs.some(c => t.includes(c)) || t.includes(region)) {
        regionEntity = region.charAt(0).toUpperCase() + region.slice(1);
      }
    }

    // Period entities
    let periodEntity = 'l6m';
    for (const [phrase, code] of Object.entries(PERIODS)) {
      if (t.includes(phrase)) { periodEntity = code; break; }
    }

    // N for top-N
    const nMatch = t.match(/top\s+(\d+)|(\d+)\s+(?:stores|skus|products)/i);
    const topN = nMatch ? parseInt(nMatch[1]||nMatch[2]) : 5;

    // Store name
    const storeMatch = DIMENSIONS.STORES.find(s => t.includes(s.name.toLowerCase().replace('spaces ','').toLowerCase()));

    return {
      raw: text,
      intents: matchedIntents.length ? matchedIntents : ['OVERVIEW'],
      categories: catEntities,
      cities: cityEntities,
      region: regionEntity,
      period: periodEntity,
      topN,
      store: storeMatch || null,
      ambiguous: matchedIntents.length === 0 || (matchedIntents.length > 2 && catEntities.length === 0),
    };
  }

  return { parse };
})();
