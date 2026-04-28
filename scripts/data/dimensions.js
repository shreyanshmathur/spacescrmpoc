/* global DIMENSIONS */
'use strict';

const DIMENSIONS = (() => {

  const STORES = [
    // Mumbai – West
    { id:'S01', name:'SPACES Bandra',       city:'Mumbai',    state:'Maharashtra', region:'West',   cluster:'Premium Mumbai', format:'Flagship', channel:'offline', size_band:'Large'  },
    { id:'S02', name:'SPACES Andheri',      city:'Mumbai',    state:'Maharashtra', region:'West',   cluster:'Mumbai Central', format:'Standard', channel:'offline', size_band:'Medium' },
    { id:'S03', name:'SPACES Lower Parel',  city:'Mumbai',    state:'Maharashtra', region:'West',   cluster:'Premium Mumbai', format:'Flagship', channel:'offline', size_band:'Large'  },
    { id:'S04', name:'SPACES Juhu',         city:'Mumbai',    state:'Maharashtra', region:'West',   cluster:'Mumbai Central', format:'Standard', channel:'offline', size_band:'Medium' },
    // Delhi – North
    { id:'S05', name:'SPACES Connaught Pl.',city:'Delhi',     state:'Delhi',       region:'North',  cluster:'Premium Delhi',  format:'Flagship', channel:'offline', size_band:'Large'  },
    { id:'S06', name:'SPACES South Extn.',  city:'Delhi',     state:'Delhi',       region:'North',  cluster:'Delhi Central',  format:'Standard', channel:'offline', size_band:'Medium' },
    { id:'S07', name:'SPACES Vasant Kunj',  city:'Delhi',     state:'Delhi',       region:'North',  cluster:'Delhi Central',  format:'Standard', channel:'offline', size_band:'Medium' },
    { id:'S08', name:'SPACES Saket',        city:'Delhi',     state:'Delhi',       region:'North',  cluster:'Premium Delhi',  format:'Flagship', channel:'offline', size_band:'Large'  },
    // Bengaluru – South
    { id:'S09', name:'SPACES Indiranagar',  city:'Bengaluru', state:'Karnataka',   region:'South',  cluster:'Premium BLR',    format:'Flagship', channel:'offline', size_band:'Large'  },
    { id:'S10', name:'SPACES Koramangala',  city:'Bengaluru', state:'Karnataka',   region:'South',  cluster:'BLR Central',    format:'Standard', channel:'offline', size_band:'Medium' },
    { id:'S11', name:'SPACES Whitefield',   city:'Bengaluru', state:'Karnataka',   region:'South',  cluster:'BLR East',       format:'Standard', channel:'offline', size_band:'Medium' },
    { id:'S12', name:'SPACES MG Road',      city:'Bengaluru', state:'Karnataka',   region:'South',  cluster:'Premium BLR',    format:'Flagship', channel:'offline', size_band:'Large'  },
    // Pune – West
    { id:'S13', name:'SPACES FC Road',      city:'Pune',      state:'Maharashtra', region:'West',   cluster:'Pune Central',   format:'Standard', channel:'offline', size_band:'Medium' },
    { id:'S14', name:'SPACES Koregaon Pk.', city:'Pune',      state:'Maharashtra', region:'West',   cluster:'Premium Pune',   format:'Standard', channel:'offline', size_band:'Medium' },
    // Hyderabad – South
    { id:'S15', name:'SPACES Banjara Hills',city:'Hyderabad', state:'Telangana',   region:'South',  cluster:'Premium HYD',    format:'Standard', channel:'offline', size_band:'Medium' },
    { id:'S16', name:'SPACES Jubilee Hills',city:'Hyderabad', state:'Telangana',   region:'South',  cluster:'Premium HYD',    format:'Standard', channel:'offline', size_band:'Medium' },
    // Chennai – South
    { id:'S17', name:'SPACES Anna Nagar',   city:'Chennai',   state:'Tamil Nadu',  region:'South',  cluster:'Chennai Central',format:'Standard', channel:'offline', size_band:'Medium' },
    { id:'S18', name:'SPACES T Nagar',      city:'Chennai',   state:'Tamil Nadu',  region:'South',  cluster:'Chennai Central',format:'Standard', channel:'offline', size_band:'Medium' },
    // Online
    { id:'S19', name:'SPACES Website',      city:'Online',    state:'Pan India',   region:'Online', cluster:'Digital',        format:'Online',   channel:'online',  size_band:'N/A'    },
    { id:'S20', name:'SPACES Marketplace',  city:'Online',    state:'Pan India',   region:'Online', cluster:'Digital',        format:'Online',   channel:'online',  size_band:'N/A'    },
  ];

  const PRODUCTS = [
    // Bath – Towels
    { sku_id:'B001', name:'Egyptian Cotton Bath Towel – Ivory',    category:'Bath', subcategory:'Towels',          collection:'Luxe',    fabric:'Egyptian Cotton', color:'Ivory',        size:'70×140cm', gsm:600, mrp:1299, cost:490, price_band:'Premium'  },
    { sku_id:'B002', name:'Egyptian Cotton Bath Towel – Charcoal', category:'Bath', subcategory:'Towels',          collection:'Luxe',    fabric:'Egyptian Cotton', color:'Charcoal',     size:'70×140cm', gsm:600, mrp:1299, cost:490, price_band:'Premium'  },
    { sku_id:'B003', name:'Pima Cotton Hand Towel – Blush',        category:'Bath', subcategory:'Towels',          collection:'Softer',  fabric:'Pima Cotton',     color:'Blush',        size:'40×60cm',  gsm:500, mrp: 599, cost:210, price_band:'Mid'      },
    { sku_id:'B004', name:'Pima Cotton Hand Towel – Sage',         category:'Bath', subcategory:'Towels',          collection:'Softer',  fabric:'Pima Cotton',     color:'Sage',         size:'40×60cm',  gsm:500, mrp: 599, cost:210, price_band:'Mid'      },
    { sku_id:'B005', name:'Ribbed Towel Set – Natural (6pc)',       category:'Bath', subcategory:'Towels',          collection:'Weave',   fabric:'Cotton',          color:'Natural',      size:'Multi',    gsm:450, mrp:2499, cost:850, price_band:'Premium'  },
    { sku_id:'B006', name:'Zero-Twist Bath Towel – White',         category:'Bath', subcategory:'Towels',          collection:'Comfort', fabric:'Zero-Twist',      color:'White',        size:'70×140cm', gsm:550, mrp: 899, cost:320, price_band:'Mid'      },
    { sku_id:'B007', name:'Bamboo Blend Bath Towel – Sand',        category:'Bath', subcategory:'Towels',          collection:'Eco',     fabric:'Bamboo-Cotton',   color:'Sand',         size:'70×140cm', gsm:520, mrp:1099, cost:400, price_band:'Mid'      },
    // Bath – Mats & Accessories
    { sku_id:'B008', name:'Tufted Bath Mat – Ivory',               category:'Bath', subcategory:'Bath Mats',       collection:'Luxe',    fabric:'Cotton',          color:'Ivory',        size:'50×80cm',  gsm:0,   mrp: 899, cost:300, price_band:'Mid'      },
    { sku_id:'B009', name:'Memory Foam Bath Mat – Grey',           category:'Bath', subcategory:'Bath Mats',       collection:'Comfort', fabric:'Memory Foam',     color:'Grey',         size:'50×80cm',  gsm:0,   mrp:1199, cost:420, price_band:'Premium'  },
    { sku_id:'B010', name:'Waffle Bathrobe – White',               category:'Bath', subcategory:'Robes',           collection:'Spa',     fabric:'Cotton',          color:'White',        size:'Free',     gsm:350, mrp:2999, cost:980, price_band:'Premium'  },
    // Bed – Bedsheets
    { sku_id:'D001', name:'Percale Bedsheet Set King – White',     category:'Bed',  subcategory:'Bedsheets',       collection:'Pure',    fabric:'Cotton Percale',  color:'White',        size:'King',     gsm:0,   mrp:3499, cost:1100,price_band:'Premium'  },
    { sku_id:'D002', name:'Percale Bedsheet Set Queen – White',    category:'Bed',  subcategory:'Bedsheets',       collection:'Pure',    fabric:'Cotton Percale',  color:'White',        size:'Queen',    gsm:0,   mrp:2999, cost: 950,price_band:'Premium'  },
    { sku_id:'D003', name:'Sateen Bedsheet Set King – Blush',      category:'Bed',  subcategory:'Bedsheets',       collection:'Sateen',  fabric:'Cotton Sateen',   color:'Blush',        size:'King',     gsm:0,   mrp:3999, cost:1250,price_band:'Luxury'   },
    { sku_id:'D004', name:'Sateen Bedsheet Set Queen – Stone',     category:'Bed',  subcategory:'Bedsheets',       collection:'Sateen',  fabric:'Cotton Sateen',   color:'Stone',        size:'Queen',    gsm:0,   mrp:3499, cost:1100,price_band:'Luxury'   },
    { sku_id:'D005', name:'Linen Blend Bedsheet – Natural',        category:'Bed',  subcategory:'Bedsheets',       collection:'Linen',   fabric:'Linen-Cotton',    color:'Natural',      size:'King',     gsm:0,   mrp:4499, cost:1500,price_band:'Luxury'   },
    { sku_id:'D006', name:'Microfibre Bedsheet King – Grey',       category:'Bed',  subcategory:'Bedsheets',       collection:'Easy',    fabric:'Microfibre',      color:'Grey',         size:'King',     gsm:0,   mrp:1499, cost: 450,price_band:'Value'    },
    // Bed – Pillowcases & Comforters
    { sku_id:'D007', name:'Percale Pillow Cover Pair – White',     category:'Bed',  subcategory:'Pillow Covers',   collection:'Pure',    fabric:'Cotton Percale',  color:'White',        size:'Std',      gsm:0,   mrp: 699, cost: 210,price_band:'Mid'      },
    { sku_id:'D008', name:'All-Season Comforter – White King',     category:'Bed',  subcategory:'Comforters',      collection:'Cloud',   fabric:'Microfibre Fill', color:'White',        size:'King',     gsm:0,   mrp:5999, cost:1900,price_band:'Luxury'   },
    { sku_id:'D009', name:'Summer Comforter – Stone Queen',        category:'Bed',  subcategory:'Comforters',      collection:'Cloud',   fabric:'Microfibre Fill', color:'Stone',        size:'Queen',    gsm:0,   mrp:4499, cost:1400,price_band:'Premium'  },
    { sku_id:'D010', name:'Duvet Cover Set King – Sage',           category:'Bed',  subcategory:'Duvet Covers',    collection:'Modern',  fabric:'Cotton Percale',  color:'Sage',         size:'King',     gsm:0,   mrp:3999, cost:1250,price_band:'Premium'  },
    // Mattress
    { sku_id:'M001', name:'Orthopedic Spring Mattress – King',     category:'Mattress', subcategory:'Spring',      collection:'Ortho',   fabric:'N/A',             color:'N/A',          size:'King',     gsm:0,   mrp:28999,cost:10500,price_band:'Premium' },
    { sku_id:'M002', name:'Orthopedic Spring Mattress – Queen',    category:'Mattress', subcategory:'Spring',      collection:'Ortho',   fabric:'N/A',             color:'N/A',          size:'Queen',    gsm:0,   mrp:24999,cost:9000, price_band:'Premium' },
    { sku_id:'M003', name:'Memory Foam Mattress – King',           category:'Mattress', subcategory:'Memory Foam', collection:'Cloud',   fabric:'N/A',             color:'N/A',          size:'King',     gsm:0,   mrp:34999,cost:12000,price_band:'Luxury'  },
    { sku_id:'M004', name:'Memory Foam Mattress – Queen',          category:'Mattress', subcategory:'Memory Foam', collection:'Cloud',   fabric:'N/A',             color:'N/A',          size:'Queen',    gsm:0,   mrp:29999,cost:10500,price_band:'Luxury'  },
    { sku_id:'M005', name:'Kids Foam Mattress',                    category:'Mattress', subcategory:'Kids',        collection:'Play',    fabric:'N/A',             color:'N/A',          size:'Single',   gsm:0,   mrp:9999, cost:3800, price_band:'Mid'     },
    // Rugs
    { sku_id:'R001', name:'Kilim Flatweave Rug 6×9 – Rust',        category:'Rugs', subcategory:'Flatweave',       collection:'Heritage',fabric:'Cotton',          color:'Rust',         size:'6×9ft',    gsm:0,   mrp:8999, cost:3200,price_band:'Premium'  },
    { sku_id:'R002', name:'Kilim Flatweave Rug 4×6 – Rust',        category:'Rugs', subcategory:'Flatweave',       collection:'Heritage',fabric:'Cotton',          color:'Rust',         size:'4×6ft',    gsm:0,   mrp:5499, cost:1900,price_band:'Mid'      },
    { sku_id:'R003', name:'Shaggy Rug 5×8 – Ivory',               category:'Rugs', subcategory:'Shaggy',          collection:'Cosy',    fabric:'Polyester',       color:'Ivory',        size:'5×8ft',    gsm:0,   mrp:6999, cost:2400,price_band:'Premium'  },
    { sku_id:'R004', name:'Jute Natural Rug 6×9',                  category:'Rugs', subcategory:'Natural',         collection:'Earth',   fabric:'Jute',            color:'Natural',      size:'6×9ft',    gsm:0,   mrp:7499, cost:2600,price_band:'Premium'  },
    { sku_id:'R005', name:'Geometric Wool Rug 4×6 – Blue',         category:'Rugs', subcategory:'Wool',            collection:'Modern',  fabric:'Wool',            color:'Blue',         size:'4×6ft',    gsm:0,   mrp:11999,cost:4200,price_band:'Luxury'   },
    { sku_id:'R006', name:'Runner Rug 2×8 – Natural',              category:'Rugs', subcategory:'Runner',          collection:'Earth',   fabric:'Jute',            color:'Natural',      size:'2×8ft',    gsm:0,   mrp:3499, cost:1200,price_band:'Mid'      },
    { sku_id:'R007', name:'Outdoor Rug 6×9 – Terracotta',          category:'Rugs', subcategory:'Outdoor',         collection:'Veranda', fabric:'Polypropylene',   color:'Terracotta',   size:'6×9ft',    gsm:0,   mrp:5999, cost:2100,price_band:'Mid'      },
    { sku_id:'R008', name:'Dhurrie Rug 5×8 – Multicolour',         category:'Rugs', subcategory:'Flatweave',       collection:'Craft',   fabric:'Cotton',          color:'Multi',        size:'5×8ft',    gsm:0,   mrp:6499, cost:2200,price_band:'Mid'      },
    // Gifting
    { sku_id:'G001', name:'Luxury Bath Gift Hamper – Premium',     category:'Gifting', subcategory:'Hampers',      collection:'Gift',    fabric:'Mixed',           color:'Mixed',        size:'N/A',      gsm:0,   mrp:3999, cost:1400,price_band:'Premium'  },
    { sku_id:'G002', name:'Bed Linen Gift Set – Classic',          category:'Gifting', subcategory:'Gift Sets',    collection:'Gift',    fabric:'Cotton',          color:'White',        size:'N/A',      gsm:0,   mrp:4999, cost:1700,price_band:'Premium'  },
    { sku_id:'G003', name:'Spa at Home Gift Box',                  category:'Gifting', subcategory:'Hampers',      collection:'Spa',     fabric:'Mixed',           color:'Mixed',        size:'N/A',      gsm:0,   mrp:2499, cost: 850,price_band:'Mid'      },
    { sku_id:'G004', name:'Scented Candle & Towel Set',            category:'Gifting', subcategory:'Gift Sets',    collection:'Aroma',   fabric:'Mixed',           color:'Ivory',        size:'N/A',      gsm:0,   mrp:1799, cost: 600,price_band:'Mid'      },
    { sku_id:'G005', name:'Wedding Gift Hamper – Deluxe',          category:'Gifting', subcategory:'Hampers',      collection:'Wedding', fabric:'Mixed',           color:'Mixed',        size:'N/A',      gsm:0,   mrp:7999, cost:2800,price_band:'Luxury'   },
    { sku_id:'G006', name:'SPACES E-Gift Card – ₹2000',            category:'Gifting', subcategory:'Gift Cards',   collection:'Digital', fabric:'N/A',             color:'N/A',          size:'N/A',      gsm:0,   mrp:2000, cost:   0,price_band:'N/A'      },
    // Cushions & Throws
    { sku_id:'C001', name:'Velvet Cushion Cover 16×16 – Teal',     category:'Cushions & Throws', subcategory:'Cushion Covers', collection:'Luxe', fabric:'Velvet', color:'Teal',      size:'16×16in',  gsm:0,   mrp: 699, cost:230, price_band:'Mid'      },
    { sku_id:'C002', name:'Velvet Cushion Cover 16×16 – Blush',    category:'Cushions & Throws', subcategory:'Cushion Covers', collection:'Luxe', fabric:'Velvet', color:'Blush',     size:'16×16in',  gsm:0,   mrp: 699, cost:230, price_band:'Mid'      },
    { sku_id:'C003', name:'Linen Cushion Cover 18×18 – Natural',   category:'Cushions & Throws', subcategory:'Cushion Covers', collection:'Linen',fabric:'Linen',  color:'Natural',   size:'18×18in',  gsm:0,   mrp: 849, cost:280, price_band:'Mid'      },
    { sku_id:'C004', name:'Embroidered Cushion Cover – Terracotta',category:'Cushions & Throws', subcategory:'Cushion Covers', collection:'Craft',fabric:'Cotton', color:'Terracotta',size:'16×16in',  gsm:0,   mrp: 999, cost:340, price_band:'Mid'      },
    { sku_id:'C005', name:'Merino Throw Blanket – Oatmeal',        category:'Cushions & Throws', subcategory:'Throws',         collection:'Cosy', fabric:'Merino Wool',color:'Oatmeal',size:'130×170cm',gsm:0,  mrp:4999, cost:1700,price_band:'Premium'  },
    { sku_id:'C006', name:'Cotton Knit Throw – Navy',              category:'Cushions & Throws', subcategory:'Throws',         collection:'Weave',fabric:'Cotton', color:'Navy',      size:'130×170cm',gsm:0,   mrp:1999, cost: 680,price_band:'Mid'      },
    { sku_id:'C007', name:'Faux Fur Throw – Ivory',                category:'Cushions & Throws', subcategory:'Throws',         collection:'Cosy', fabric:'Faux Fur',color:'Ivory',    size:'130×150cm',gsm:0,   mrp:2999, cost: 950,price_band:'Premium'  },
    { sku_id:'C008', name:'Woven Cushion Cover Set 4pc – Sage',    category:'Cushions & Throws', subcategory:'Cushion Covers', collection:'Modern',fabric:'Cotton',color:'Sage',     size:'16×16in',  gsm:0,   mrp:1999, cost: 650,price_band:'Mid'      },
  ];

  const CATEGORIES = [...new Set(PRODUCTS.map(p => p.category))];
  const CITIES     = [...new Set(STORES.map(s => s.city))];
  const REGIONS    = [...new Set(STORES.map(s => s.region))];

  // Date spine: Jan 2024 – Apr 2026 (monthly)
  const MONTHS = [];
  for (let y = 2024; y <= 2026; y++) {
    const maxM = y === 2026 ? 4 : 12;
    for (let m = 1; m <= maxM; m++) {
      const label = new Date(y, m-1, 1).toLocaleString('en-IN', { month:'short', year:'numeric' });
      MONTHS.push({ key:`${y}-${String(m).padStart(2,'0')}`, year:y, month:m, q:`Q${Math.ceil(m/3)}`, label,
        season: m >= 4 && m <= 7 ? 'Summer' : m >= 8 && m <= 9 ? 'Monsoon' : m >= 10 && m <= 11 ? 'Festive' : 'Winter' });
    }
  }

  const PROMOTIONS = [
    { id:'PR01', name:'Republic Day Sale',    type:'Percentage', depth:15, months:['2024-01','2025-01','2026-01'] },
    { id:'PR02', name:'Valentine\'s Special', type:'Bundle',     depth:10, months:['2024-02','2025-02','2026-02'] },
    { id:'PR03', name:'Spring Refresh',       type:'Percentage', depth:12, months:['2024-03','2025-03'] },
    { id:'PR04', name:'Summer Sale',          type:'Percentage', depth:20, months:['2024-04','2024-05','2025-04','2025-05'] },
    { id:'PR05', name:'End of Season – Bed',  type:'Clearance',  depth:30, months:['2024-06','2025-06'] },
    { id:'PR06', name:'Independence Day',     type:'Percentage', depth:18, months:['2024-08','2025-08'] },
    { id:'PR07', name:'Onam Special',         type:'Percentage', depth:15, months:['2024-09','2025-09'] },
    { id:'PR08', name:'Diwali Grand Sale',    type:'Percentage', depth:25, months:['2024-10','2024-11','2025-10','2025-11'] },
    { id:'PR09', name:'Year End Sale',        type:'Clearance',  depth:35, months:['2024-12','2025-12'] },
    { id:'PR10', name:'New Year Fresh Start', type:'Bundle',     depth:15, months:['2025-01','2026-01'] },
    { id:'PR11', name:'Bath Week',            type:'Category',   depth:20, months:['2024-07','2025-07'] },
    { id:'PR12', name:'Home Refresh',         type:'Percentage', depth:15, months:['2025-03','2026-03'] },
    { id:'PR13', name:'Wedding Season',       type:'Bundle',     depth:12, months:['2025-02','2025-03','2026-02','2026-03'] },
    { id:'PR14', name:'Monsoon Must-Haves',   type:'Percentage', depth:10, months:['2024-08','2025-08'] },
    { id:'PR15', name:'Flash Sale – Rugs',    type:'Clearance',  depth:40, months:['2025-06','2026-04'] },
  ];

  return { STORES, PRODUCTS, CATEGORIES, CITIES, REGIONS, MONTHS, PROMOTIONS };
})();
