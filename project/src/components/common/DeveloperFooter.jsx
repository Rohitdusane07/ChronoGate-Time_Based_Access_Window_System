import { ExternalLink } from 'lucide-react';

const LINKEDIN_URL = 'https://www.linkedin.com/in/rohitdusane07/';

export default function DeveloperFooter({ compact = false }) {
  return (
    <footer className={`dev-footer ${compact ? 'dev-footer-compact' : ''}`}>
      <span>Developed by</span>
      <a
        href={LINKEDIN_URL}
        target="_blank"
        rel="noopener noreferrer"
        className="dev-footer-link"
        title="Visit Rohit Vijay Dusane on LinkedIn"
      >
        @ Rohit Vijay Dusane
        <ExternalLink size={12} />
      </a>
    </footer>
  );
}
