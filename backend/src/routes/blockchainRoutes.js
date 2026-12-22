const express = require('express');
const db = require('../database');
const blockchainService = require('../services/blockchainService');

const router = express.Router();

// GET /api/blockchain/blocks (Ledger Explorer)
router.get('/blocks', (req, res) => {
  try {
    const blocks = db.find('blockchainBlocks');
    blocks.sort((a, b) => b.blockNumber - a.blockNumber);

    const certificates = db.find('certificates');
    const totalIssued = certificates.length;
    const totalRevoked = certificates.filter(c => c.isRevoked).length;
    const totalActive = totalIssued - totalRevoked;

    return res.json({
      success: true,
      network: blockchainService.network,
      contractAddress: blockchainService.contractAddress,
      stats: {
        totalBlocks: blocks.length,
        totalIssued,
        totalActive,
        totalRevoked,
        latestBlockNumber: blocks.length > 0 ? blocks[0].blockNumber : 0
      },
      blocks
    });
  } catch (error) {
    console.error('[Blockchain Blocks Error]', error);
    return res.status(500).json({ success: false, message: 'Failed to query blockchain blocks' });
  }
});

// GET /api/blockchain/blocks/:blockNumber
router.get('/blocks/:blockNumber', (req, res) => {
  try {
    const block = db.findOne('blockchainBlocks', { blockNumber: parseInt(req.params.blockNumber, 10) });
    if (!block) {
      return res.status(404).json({ success: false, message: 'Block not found' });
    }
    return res.json({ success: true, block });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Failed to query block' });
  }
});

module.exports = router;
