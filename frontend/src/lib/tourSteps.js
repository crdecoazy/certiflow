export const tourDefinitions = {
  student: [
    {
      targetId: 'nav-brand',
      title: 'Welcome to CertiFlow',
      content: 'Your secure, blockchain-backed academic management and verifiable credential portal.',
      position: 'bottom',
    },
    {
      targetId: 'student-profile-card',
      title: 'Profile & Course Mapping',
      content: 'Here you can view your assigned academic program, current semester progress, and verified GPA metrics.',
      position: 'bottom',
    },
    {
      targetId: 'student-assigned-course',
      title: 'Assigned Course & Section',
      content: 'Check your currently mapped lecture courses and faculty instructors in real time.',
      position: 'top',
    },
    {
      targetId: 'btn-raise-grievance',
      title: 'Raise Grievance / Complaint',
      content: 'If your course mapping or class assignment is incorrect, click here to submit a ticket directly to the college administration.',
      position: 'left',
    },
    {
      targetId: 'nav-wallet-link',
      title: 'Digital Wallet',
      content: 'Access your tamper-proof degree certificates, download signed vector PDFs, and inspect cryptographic blockchain seals.',
      position: 'bottom',
    },
    {
      targetId: 'btn-tour-restart',
      title: 'On-Demand Help Wizard',
      content: 'You can restart this interactive guided tour at any time by clicking the Tour button in the navigation bar.',
      position: 'bottom',
    }
  ],

  admin: [
    {
      targetId: 'nav-brand',
      title: 'Administrative Command Center',
      content: 'Manage student records, resolve course grievances, mint blockchain certificates, and oversee the immutable ledger.',
      position: 'bottom',
    },
    {
      targetId: 'admin-stats-grid',
      title: 'Real-Time Metrics Overview',
      content: 'Monitor registered students, pending helpdesk tickets, and total blockchain blocks on the network.',
      position: 'bottom',
    },
    {
      targetId: 'admin-nav-students',
      title: 'Student Roster & Alignment',
      content: 'Full CRUD interface to manage student enrollments, departments, and course alignment.',
      position: 'bottom',
    },
    {
      targetId: 'admin-nav-grievances',
      title: 'Grievance Resolution Queue',
      content: 'Review student course assignment complaints, update database records inline, and trigger automated notifications.',
      position: 'bottom',
    },
    {
      targetId: 'admin-nav-issuance',
      title: 'Single & Batch CSV Issuance',
      content: 'Generate tamper-proof PDF certificates with embedded QR codes and write cryptographic SHA-256 hashes to the blockchain.',
      position: 'bottom',
    },
    {
      targetId: 'admin-nav-blockchain',
      title: 'Blockchain Ledger & Revocation',
      content: 'Inspect mined blocks, transaction hashes, IPFS CIDs, and execute the official Certificate Revocation Protocol.',
      position: 'bottom',
    }
  ],

  verifier: [
    {
      targetId: 'verifier-tabs',
      title: 'Verification Modes',
      content: 'Choose between Live Webcam QR scanning, PDF Document cryptographic hash matching, or direct Certificate ID search.',
      position: 'bottom',
    },
    {
      targetId: 'verifier-tab-qr',
      title: 'QR Code Instant Scan',
      content: 'Point your camera at a certificate QR code or upload a QR snapshot to verify authenticity instantly.',
      position: 'top',
    },
    {
      targetId: 'verifier-tab-pdf',
      title: 'PDF Document Validation',
      content: 'Drag and drop any student certificate PDF to compute its SHA-256 hash in real time against the blockchain ledger.',
      position: 'top',
    }
  ]
};
