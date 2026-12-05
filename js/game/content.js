/**
 * Résumé content used by the game (terminal panels, toasts, end screen).
 * The plain HTML résumé in index.html carries the same facts.
 */
export const PROFILE = {
  name: 'kaव्य',
  fullName: 'Kavya Rishi',
  title: 'Backend Software Engineer',
  tagline: 'Go · Distributed Systems',
  email: 'rishikavya19@gmail.com',
  github: 'https://github.com/rishirishhh',
  githubLabel: 'github.com/rishirishhh',
  linkedin: 'https://www.linkedin.com/in/kavya-rishi-5a0998202',
  linkedinLabel: 'linkedin.com/in/kavya-rishi-5a0998202',
};

export const SKILLS = [
  { group: 'Languages', items: ['Go', 'TypeScript', 'JavaScript', 'Python', 'Java', 'SQL'] },
  { group: 'Backend & APIs', items: ['Gin', 'Fiber', 'Node.js', 'Flask', 'REST', 'gRPC', 'WebSockets', 'WebRTC signaling'] },
  { group: 'Data & Messaging', items: ['PostgreSQL', 'MongoDB', 'Redis', 'Apache Kafka'] },
  { group: 'Cloud & DevOps', items: ['GCP', 'AWS S3', 'Docker', 'Kubernetes', 'Linux', 'Git', 'CI/CD'] },
  { group: 'Observability', items: ['Prometheus', 'Grafana', 'pprof', 'Load testing'] },
];

export const ACHIEVEMENTS = [
  { title: 'Amazon HackOn: Top 10', detail: 'Top 10 of 4,000 teams. Demoed the Augine prototype at Amazon Hyderabad.' },
  { title: 'PECFEST CTF 2021: 2nd place', detail: 'Cybersecurity capture-the-flag competition.' },
  { title: 'CanSat 2022: World rank 11', detail: 'International CanSat Competition, remote demonstration category.' },
];

const list = (items) => `<ul>${items.map((i) => `<li>${i}</li>`).join('')}</ul>`;

/** Info terminals placed through the level, keyed by id. */
export const TERMINALS = {
  about: {
    kicker: 'README.md',
    title: 'kaव्य',
    html: `
      <p class="dlg-lead">Backend Software Engineer · Go · Distributed Systems</p>
      <p>This level is my résumé. Each zone is a section: skills, Amazon, AESL, EmberDB, education.
      Read the terminals, collect commits, fix bugs (jump on them), and ship to production at the end.</p>
      <p class="dlg-links">
        <a href="mailto:${PROFILE.email}">${PROFILE.email}</a>
        <a href="${PROFILE.github}" target="_blank" rel="noopener">${PROFILE.githubLabel}</a>
        <a href="${PROFILE.linkedin}" target="_blank" rel="noopener">LinkedIn</a>
      </p>`,
  },
  amazon: {
    kicker: 'May 2023 — Jul 2023 · Hyderabad',
    title: 'SDE Intern · Amazon',
    html: list([
      'Developed a report generation system for the Manifesting Service to support charge eligibility determination and carrier billing.',
      'Improved charge eligibility and carrier billing processes, achieving <strong>$350,000 in monthly savings</strong>.',
    ]) + '<p class="dlg-hint">Collect all 10 coins in this zone: $35K each.</p>',
  },
  aesl: {
    kicker: 'Dec 2024 — Present · Noida',
    title: 'Software Engineer · AESL',
    html: list([
      'Built REST APIs in Go with MongoDB and Redis for content management workflows serving <strong>10,000+ daily active learners</strong>.',
      'Implemented JWT authentication, RBAC, audit trails and rate limiting.',
      'Containerized services with Docker and monitored them with Prometheus, improving deployment reliability and operational visibility.',
      'Also: Crystal signaling and the Kafka telemetry pipeline. Their terminals are further ahead.',
    ]),
  },
  content: {
    kicker: 'AESL · Content platform',
    title: 'Caching cut latency 55%',
    html: list([
      'Reduced average API latency by <strong>55%</strong> through Redis caching and background jobs.',
      'Media delivery on Amazon S3 with signed URLs for <strong>25,000+</strong> educational assets: videos, PDFs and assessments.',
    ]) + '<p class="dlg-hint">Run across the glowing cache pads to clear the long gap.</p>',
  },
  crystal: {
    kicker: 'AESL · Crystal (WebRTC mentoring)',
    title: 'Real-time signaling',
    html: list([
      'Architected Go and WebSocket signaling services handling <strong>500+ live sessions a day</strong> (~30K mentoring minutes).',
      'Redis Pub/Sub for cross-node room coordination and presence tracking; <strong>p99 signaling ~120 ms</strong> at peak evening load.',
      'Redis-backed session resume and rate limiting raised reconnect success after network drops from <strong>71% to 93%</strong>.',
      'Jitter, packet loss and RTT exported to Prometheus showed where TURN fallback was needed, cutting unintended session drops from <strong>6% to 2.5%</strong>.',
    ]) + '<p class="dlg-hint">The relay platforms move in sync, like nodes sharing one Pub/Sub channel.</p>',
  },
  kafka: {
    kicker: 'AESL · Crystal telemetry',
    title: 'Kafka event pipeline',
    html: list([
      'Built a Kafka pipeline for session lifecycle and quality telemetry: <strong>~250K events a day</strong>.',
      'Separates signaling from analytics, recording triggers and notifications.',
      'Idempotent consumers with <strong>at-least-once delivery</strong>.',
    ]) + '<p class="dlg-hint">Ride the conveyors. Events stay in order.</p>',
  },
  ember: {
    kicker: 'Open source · Go',
    title: 'EmberDB: Raft key-value store',
    html: list([
      'Distributed key-value store using Raft consensus for leader election, log replication, and quorum-based reads and writes. A three-node cluster tolerates one node failure.',
      'Durable bbolt-backed logs, snapshots, restart recovery, TTL expiration, versioned compare-and-set, atomic conditional transactions and replicated request deduplication.',
      'Authenticated RESP2 and HTTP APIs with bounded requests and connections; a leader-aware CLI with retries; Docker Compose for a three-node deployment.',
    ]) + `<p class="dlg-links"><a href="https://github.com/rishirishhh/emberDB" target="_blank" rel="noopener">github.com/rishirishhh/emberDB</a></p>
      <p class="dlg-hint">One of the three nodes will fail under you. The cluster still has quorum.</p>`,
  },
  education: {
    kicker: '2020 — 2024 · Chandigarh',
    title: 'Punjab Engineering College',
    html: `<p>B.Tech, Computer Science &amp; Engineering.</p>
      <p class="dlg-hint">Three achievement trophies are hidden on the platforms ahead.</p>`,
  },
};
