/* global FACTS */
'use strict';

// Generate and expose all fact tables at load time
const FACTS = (() => {
  console.time('data-gen');
  const SALES     = SYNTHETIC.generateSalesFacts();
  const INVENTORY = SYNTHETIC.generateInventoryFacts(SALES);
  const RETURNS   = SYNTHETIC.generateReturnsFacts(SALES);
  const TRANSFERS = SYNTHETIC.generateTransfersFacts();
  console.timeEnd('data-gen');
  console.log(`Facts: ${SALES.length} sales, ${INVENTORY.length} inventory, ${RETURNS.length} returns, ${TRANSFERS.length} transfers`);
  return { SALES, INVENTORY, RETURNS, TRANSFERS };
})();
