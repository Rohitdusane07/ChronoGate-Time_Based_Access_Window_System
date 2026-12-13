export const PROTECTED_RESOURCES = [
  {
    id: 'res-dashboard',
    name: 'Dashboard Resources',
    description: 'Operational dashboards and monitoring panels.',
    icon: 'layout',
    payload: {
      metrics: { uptime: '99.98%', activeNodes: 14, region: 'ap-south-1' },
      summary: 'Protected operational telemetry feed.',
    },
  },
  {
    id: 'res-documents',
    name: 'Project Documents',
    description: 'Shared project files and specifications.',
    icon: 'folder',
    payload: {
      documents: [
        { title: 'Architecture_Spec_v2.pdf', classification: 'Confidential', updated: '2026-12-01' },
        { title: 'Security_Controls_Matrix.xlsx', classification: 'Restricted', updated: '2026-12-05' },
      ],
    },
  },
  {
    id: 'res-reports',
    name: 'Reports',
    description: 'Financial and operational report exports.',
    icon: 'chart',
    payload: {
      reports: [
        { name: 'Q4_Compliance_Audit.pdf', quarter: 'Q4 2026' },
        { name: 'Monthly_Access_Summary.csv', quarter: 'Dec 2026' },
      ],
    },
  },
  {
    id: 'res-files',
    name: 'Private Files',
    description: 'Restricted personal storage area.',
    icon: 'lock',
    payload: {
      vaultStatus: 'Unlocked for current time window',
      filesCount: 6,
    },
  },
];
