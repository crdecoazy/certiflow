const crypto = require('crypto');
const db = require('../database');

class BlockchainService {
  constructor() {
    this.genesisHash = '0x0000000000000000000000000000000000000000000000000000000000000000';
    this.contractAddress = '0x8f3c7A326d7f0274296C035C83E48fDEE9b10C5e';
    this.network = 'Ethereum Sepolia Testnet (Simulated / RPC)';
  }

  // Compute raw SHA-256 hash of buffer or string
  computeSHA256(data) {
    if (Buffer.isBuffer(data)) {
      return crypto.createHash('sha256').update(data).digest('hex');
    }
    return crypto.createHash('sha256').update(String(data), 'utf8').digest('hex');
  }

  // Generate deterministic IPFS CID (Base58 style Qm...)
  generateIPFSCID(sha256Hash) {
    const rawBuffer = Buffer.from(sha256Hash, 'hex');
    // Multihash prefix for sha256 (0x12) + length (0x20)
    const multihash = Buffer.concat([Buffer.from([0x12, 0x20]), rawBuffer]);
    return 'Qm' + multihash.toString('hex').substring(0, 44);
  }

  // Generate Ethereum-style Transaction Hash
  generateTxHash() {
    return '0x' + crypto.randomBytes(32).toString('hex');
  }

  // Get the latest block from database or genesis
  getLatestBlock() {
    const blocks = db.find('blockchainBlocks');
    if (blocks.length === 0) return null;
    return blocks.sort((a, b) => b.blockNumber - a.blockNumber)[0];
  }

  // Mine a new block on the immutable ledger
  mineBlock({ certificateId, certificateNumber, recipient, degree, sha256Hash, ipfsCID }) {
    const latest = this.getLatestBlock();
    const blockNumber = latest ? latest.blockNumber + 1 : 1;
    const previousBlockHash = latest ? latest.blockHash : this.genesisHash;
    const timestamp = new Date().toISOString();
    const nonce = Math.floor(Math.random() * 100000);
    const gasUsed = 21000 + Math.floor(Math.random() * 8500);
    const txHash = this.generateTxHash();

    // Compute cryptographic block hash
    const blockPayload = `${blockNumber}${previousBlockHash}${sha256Hash}${timestamp}${nonce}`;
    const blockHash = '0x' + this.computeSHA256(blockPayload);

    const block = {
      id: `blk_${blockNumber}_${Date.now()}`,
      blockNumber,
      blockHash,
      previousBlockHash,
      txHash,
      contractAddress: this.contractAddress,
      certificateId,
      certificateNumber,
      recipient,
      degree,
      sha256Hash,
      ipfsCID,
      gasUsed,
      gasFeeGwei: 18.5,
      miner: '0x3A24E0F7d806D378c5C9aD9e6EAA2B8f5E9f1165',
      timestamp,
      status: 'CONFIRMED'
    };

    db.insert('blockchainBlocks', block);
    return block;
  }

  // Verify certificate by SHA-256 hash against blockchain records
  verifyByHash(targetHash) {
    if (!targetHash) return { valid: false, message: 'Invalid or missing hash' };

    const normalizedHash = targetHash.trim().toLowerCase();
    const certificate = db.findOne('certificates', { sha256Hash: normalizedHash });

    if (!certificate) {
      return {
        valid: false,
        status: 'FORGED_OR_UNREGISTERED',
        message: 'The cryptographic hash does not exist on the CertiFlow blockchain ledger. Document may be forged or tampered.',
        searchedHash: normalizedHash
      };
    }

    if (certificate.isRevoked) {
      return {
        valid: false,
        status: 'REVOKED',
        message: `This certificate was officially revoked by the institution. Reason: ${certificate.revocationReason || 'Administrative error'}.`,
        certificate,
        revokedAt: certificate.revokedAt,
        revocationReason: certificate.revocationReason
      };
    }

    const block = db.findOne('blockchainBlocks', { certificateId: certificate.id }) || {
      blockNumber: certificate.blockNumber,
      txHash: certificate.blockchainTxHash,
      blockHash: '0x' + certificate.sha256Hash.substring(0, 64)
    };

    return {
      valid: true,
      status: 'AUTHENTIC',
      message: 'Certificate is authentic, digitally verified, and sealed on the immutable blockchain ledger.',
      certificate,
      block,
      ipfsCID: certificate.ipfsCID,
      verifiedAt: new Date().toISOString()
    };
  }

  // Verify certificate by Certificate Number or ID
  verifyById(certIdentifier) {
    if (!certIdentifier) return { valid: false, message: 'Invalid certificate identifier' };

    let cert = db.findById('certificates', certIdentifier);
    if (!cert) {
      cert = db.findOne('certificates', { certificateNumber: certIdentifier });
    }

    if (!cert) {
      return {
        valid: false,
        status: 'NOT_FOUND',
        message: 'No certificate found with the provided identifier.'
      };
    }

    return this.verifyByHash(cert.sha256Hash);
  }

  // Revoke certificate on-chain
  revokeCertificate(certificateId, reason = 'Issued in error') {
    const cert = db.findById('certificates', certificateId);
    if (!cert) return null;

    const revocationTxHash = this.generateTxHash();
    const updatedCert = db.update('certificates', certificateId, {
      isRevoked: true,
      revocationReason: reason,
      revokedAt: new Date().toISOString(),
      revocationTxHash
    });

    return updatedCert;
  }
}

const blockchainService = new BlockchainService();
module.exports = blockchainService;
