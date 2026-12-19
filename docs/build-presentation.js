const pptxgen = require('pptxgenjs');
const React = require('react');
const ReactDOMServer = require('react-dom/server');
const sharp = require('sharp');
const fa = require('react-icons/fa');
const { applyTheme } = require('/mnt/skills/public/pptx/scripts/apply_theme.js');

const DIAG = '/mnt/project-files/hotel-cloud-project/docs/diagrams/';
const OUT = process.argv[2] || 'deck.pptx';

const THEME = {
  name: 'GlobalStay Navy Gold',
  headFontFace: 'Cambria',
  bodyFontFace: 'Calibri',
  colors: {
    dk1: '1B2433', lt1: 'FFFFFF', dk2: '13294B', lt2: 'EEF2F8',
    accent1: 'C8A04A', accent2: '2E6FBF', accent3: '2F8F6B', accent4: 'C0392B', accent5: '7A5AB8', accent6: '5B6578',
    hlink: '2E6FBF', folHlink: '7A5AB8',
  },
};
const HEX = { navy: '13294B', gold: 'C8A04A', ink: '1B2433', mute: '5B6578', light: 'EEF2F8', grid: 'D5DCE8', green: '2F8F6B', red: 'C0392B', blue: '2E6FBF' };

async function icon(Comp, color = '#FFFFFF', size = 256) {
  const svg = ReactDOMServer.renderToStaticMarkup(React.createElement(Comp, { color, size: String(size) }));
  const buf = await sharp(Buffer.from(svg)).png().toBuffer();
  return 'image/png;base64,' + buf.toString('base64');
}

(async () => {
  const pres = new pptxgen();
  pres.layout = 'LAYOUT_WIDE'; // 13.33 x 7.5
  pres.theme = { headFontFace: THEME.headFontFace, bodyFontFace: THEME.bodyFontFace };
  pres.title = 'Global Property Reservation & Dynamic Pricing Engine';
  pres.author = 'Mostafa Lotfy, Shaden Ibrahim, Filopater Nabil';
  pres.subject = 'ECE4307 Cloud Computing - Final Project, Case 27';
  const C = pres.SchemeColor;

  pres.defineSlideMaster({
    title: 'TITLE_DARK',
    background: { color: C.text2 },
    objects: [
      { placeholder: { options: { name: 'title', type: 'title', x: 0.8, y: 2.0, w: 11.7, h: 1.9, fontFace: THEME.headFontFace, fontSize: 44, bold: true, color: C.background1, valign: 'bottom', align: 'left', margin: 0 }, text: '' } },
      { placeholder: { options: { name: 'body', type: 'body', x: 0.8, y: 4.05, w: 11.7, h: 1.0, fontSize: 20, color: C.accent1, valign: 'top', margin: 0 }, text: '' } },
    ],
  });
  pres.defineSlideMaster({
    title: 'CONTENT',
    background: { color: C.background1 },
    margin: [0.5, 0.6, 0.6, 0.6],
    objects: [
      { placeholder: { options: { name: 'title', type: 'title', x: 0.6, y: 0.35, w: 12.1, h: 0.85, fontFace: THEME.headFontFace, fontSize: 32, bold: true, color: C.text2, valign: 'middle', align: 'left', margin: 0 }, text: '' } },
      { text: { text: 'ECE4307 Cloud Computing  ·  Case 27  ·  Global Property Reservation & Dynamic Pricing Engine', options: { x: 0.6, y: 7.05, w: 10, h: 0.3, fontSize: 10, color: C.accent6, margin: 0 } } },
    ],
    slideNumber: { x: 12.2, y: 7.05, w: 0.5, h: 0.3, fontSize: 10, color: C.accent6, align: 'right' },
  });

  const I = {
    hotel: await icon(fa.FaHotel), cloud: await icon(fa.FaCloud), server: await icon(fa.FaServer), db: await icon(fa.FaDatabase),
    shield: await icon(fa.FaShieldAlt), net: await icon(fa.FaNetworkWired), lock: await icon(fa.FaLock), user: await icon(fa.FaUserShield),
    eye: await icon(fa.FaEye), file: await icon(fa.FaFileContract), bolt: await icon(fa.FaBolt), sync: await icon(fa.FaSyncAlt),
    layers: await icon(fa.FaLayerGroup), cubes: await icon(fa.FaCubes), chart: await icon(fa.FaChartLine), code: await icon(fa.FaCode),
    vial: await icon(fa.FaVial), rocket: await icon(fa.FaRocket), clip: await icon(fa.FaClipboardList), sliders: await icon(fa.FaSlidersH),
    unlink: await icon(fa.FaUnlink), expand: await icon(fa.FaExpandArrowsAlt), heart: await icon(fa.FaHeartbeat), globe: await icon(fa.FaGlobeAmericas),
    card: await icon(fa.FaCreditCard), robot: await icon(fa.FaRobot), key: await icon(fa.FaKey), plug: await icon(fa.FaPlug),
  };

  // icon in a coloured circle
  const dot = (s, img, x, y, d = 0.62, fill = C.text2, name = 'icon') => {
    s.addShape(pres.shapes.OVAL, { x, y, w: d, h: d, fill: { color: fill }, line: { type: 'none' }, objectName: name + ' circle' });
    s.addImage({ data: img, x: x + d * 0.22, y: y + d * 0.22, w: d * 0.56, h: d * 0.56, objectName: name, altText: '' });
  };
  const card = (s, x, y, w, h, fill = C.background2, name = 'card') =>
    s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y, w, h, rectRadius: 0.08, fill: { color: fill }, line: { type: 'none' }, objectName: name });
  const T = (s, text, o) => s.addText(text, { isTextBox: true, margin: 0, color: C.text1, fontSize: 14, valign: 'top', ...o });
  const content = (title) => { const s = pres.addSlide({ masterName: 'CONTENT' }); s.addText(title, { placeholder: 'title' }); return s; };

  // ---------------------------------------------------------------- 1 Title
  {
    const s = pres.addSlide({ masterName: 'TITLE_DARK' });
    s.addText('Global Property Reservation & Dynamic Pricing Engine', { placeholder: 'title' });
    s.addText('Case 27 · International Hotel Group · ECE4307 Cloud Computing Final Project', { placeholder: 'body' });
    dot(s, I.hotel, 0.8, 0.8, 0.9, C.accent1, 'hotel icon');
    T(s, 'Team', { x: 0.8, y: 5.45, w: 3, h: 0.35, fontSize: 14, bold: true, color: C.accent1 });
    T(s, [
      { text: 'Mostafa Lotfy – 221004144  ·  Frontend', options: { breakLine: true } },
      { text: 'Shaden Ibrahim – 221004600  ·  Database (DBA)', options: { breakLine: true } },
      { text: 'Filopater Nabil – 221005930  ·  Backend & DevOps' },
    ], { x: 0.8, y: 5.8, w: 7, h: 1.1, fontSize: 15, color: C.background1, paraSpaceAfter: 3 });
    T(s, 'Instructor: Dr. Khaled Soliman', { x: 8.5, y: 6.5, w: 4.2, h: 0.35, fontSize: 14, color: C.background2, align: 'right' });
    s.addNotes('Introduce the team and the case: a hotel group with 200 properties that must sell rooms 24/7 through its own web and mobile apps and through online travel agencies, without ever selling the same room twice.');
  }

  // ---------------------------------------------------------------- 2 Problem & cloud value
  {
    const s = content('Why this hotel group needs the cloud');
    const stats = [['200', 'hotels worldwide sharing one live room inventory'], ['24/7', 'searches from guests, mobile apps and OTA partners in every time zone'], ['0', 'double bookings allowed: each one is lost revenue and a lost guest']];
    stats.forEach(([n, l], i) => {
      const x = 0.6 + i * 4.1;
      card(s, x, 1.45, 3.8, 1.9, C.background2, 'stat card');
      T(s, n, { x: x + 0.3, y: 1.6, w: 3.2, h: 0.95, fontSize: 54, bold: true, color: C.text2, fontFace: THEME.headFontFace });
      T(s, l, { x: x + 0.3, y: 2.55, w: 3.3, h: 0.7, fontSize: 14, color: C.accent6 });
    });
    T(s, 'Value of the cloud for this case', { x: 0.6, y: 3.7, w: 8, h: 0.4, fontSize: 20, bold: true, color: C.text2 });
    const vals = [
      [I.expand, 'Elastic capacity', 'Scale search APIs out for holiday peaks and back in overnight; pay only for what runs.'],
      [I.globe, 'Global reach', 'Regions and edge locations close to guests in the Americas, Europe, Africa and Asia.'],
      [I.heart, 'Built-in resilience', 'Multi-AZ, managed backups and auto-recovery instead of building our own data centres.'],
      [I.bolt, 'Speed to market', 'New pricing rules ship through CI/CD in minutes, with no hardware to buy.'],
    ];
    vals.forEach(([ic, h, b], i) => {
      const x = 0.6 + (i % 2) * 6.15, y = 4.25 + Math.floor(i / 2) * 1.3;
      dot(s, ic, x, y, 0.6, C.accent1, h + ' icon');
      T(s, h, { x: x + 0.8, y: y - 0.02, w: 5.2, h: 0.35, fontSize: 16, bold: true, color: C.text2 });
      T(s, b, { x: x + 0.8, y: y + 0.35, w: 5.2, h: 0.75, fontSize: 14 });
    });
    s.addNotes('The business problem: slow search or a double booking sends the guest to a rival chain. The cloud gives elastic capacity, global presence and managed resilience without capital spending.');
  }

  // ---------------------------------------------------------------- 3 Models
  {
    const s = content('Cloud type, service model and virtualization layer');
    const cols = [
      [I.cloud, 'Cloud type: Public', ['AWS public cloud for compute and data', 'Cloudflare global edge as the Zero-Trust front door', 'No hardware owned, global regions on demand']],
      [I.layers, 'Service model: IaaS → PaaS', ['Prototype: IaaS on Amazon EC2 + VPC, we manage the OS and containers', 'Managed datastore: Amazon RDS (PaaS)', 'Production: PaaS on ECS Fargate + Aurora DSQL']],
      [I.cubes, 'Virtualization layer', ['AWS Nitro System hypervisor (KVM-based) runs every EC2 instance', 'Docker containers package the API and Nginx client', 'Fargate uses Firecracker micro-VMs per task in production']],
    ];
    cols.forEach(([ic, h, items], i) => {
      const x = 0.6 + i * 4.1;
      card(s, x, 1.45, 3.8, 5.3, C.background2, h + ' card');
      dot(s, ic, x + 0.3, 1.7, 0.75, C.text2, h + ' icon');
      T(s, h, { x: x + 0.3, y: 2.6, w: 3.3, h: 0.75, fontSize: 19, bold: true, color: C.text2, valign: 'top' });
      T(s, items.map((t, j) => ({ text: t, options: { bullet: true, breakLine: j < items.length - 1 } })), { x: x + 0.3, y: 3.45, w: 3.25, h: 3.1, fontSize: 16, paraSpaceAfter: 12 });
    });
    s.addNotes('We use the public cloud. The prototype is IaaS because the brief asks us to build servers and a jump server; the database is already a managed service. The production design moves to containers on Fargate (PaaS) so AWS also patches the hosts.');
  }

  // ---------------------------------------------------------------- 4 Prototype architecture
  {
    const s = content('Prototype architecture we built on AWS');
    s.addImage({ path: DIAG + 'architecture-prototype.png', x: (13.333 - 5.55 * 3200 / 1604) / 2, y: 1.3, w: 5.55 * 3200 / 1604, h: 5.55, objectName: 'prototype architecture diagram', altText: 'Prototype architecture: clients through Cloudflare to a VPC with web, jump, API servers and RDS' });
    s.addNotes('Walk the request path: guest to Cloudflare to the web server in the public subnet, which proxies to the API in a private subnet, which talks to RDS in isolated subnets. Admins reach the database only through the jump server. GitHub Actions deploys through SSM.');
  }

  // ---------------------------------------------------------------- 5 Infrastructure resources
  {
    const s = content('Infrastructure resources: network, compute, datastores');
    const rows = [
      [I.net, 'Network', ['VPC 10.0.0.0/16 across 2 Availability Zones', 'Public, private-app and isolated-DB subnets', 'Internet + NAT gateways, S3 gateway endpoint', 'Security groups chained tier to tier', 'Cloudflare Tunnel, WAF, DDoS, load balancing']],
      [I.server, 'Compute', ['Web server: EC2 t3.micro, Nginx container', 'API server: EC2 t3.micro, Node.js container', 'Jump Server: EC2 t3.micro bastion', 'Lambda: incident alerter (event-driven)', 'Production: ECS Fargate with auto scaling']],
      [I.db, 'Datastores', ['RDS PostgreSQL, encrypted, private', 'EXCLUDE constraint stops overlapping stays', 'S3: release artifacts + room images', 'Secrets Manager + SSM Parameter Store', 'Production: Aurora DSQL multi-region']],
    ];
    rows.forEach(([ic, h, items], i) => {
      const x = 0.6 + i * 4.1;
      dot(s, ic, x, 1.5, 0.7, C.accent1, h + ' icon');
      T(s, h, { x: x + 0.9, y: 1.6, w: 3, h: 0.5, fontSize: 22, bold: true, color: C.text2 });
      card(s, x, 2.4, 3.8, 4.35, C.background2, h + ' list card');
      T(s, items.map((t, j) => ({ text: t, options: { bullet: true, breakLine: j < items.length - 1 } })), { x: x + 0.25, y: 2.6, w: 3.35, h: 4.0, fontSize: 15, paraSpaceAfter: 9 });
    });
    s.addNotes('Network technologies, compute types and datastores. Note the isolated database subnets have no route to the internet at all.');
  }

  // ---------------------------------------------------------------- 6 Production target
  {
    const s = content('Production target: three regions, one consistent inventory');
    s.addImage({ path: DIAG + 'architecture-production.png', x: (13.333 - 5.55 * 3200 / 1726) / 2, y: 1.3, w: 5.55 * 3200 / 1726, h: 5.55, objectName: 'production architecture diagram', altText: 'Production: Cloudflare to three AWS regions with ECS Fargate, all writing to an Aurora DSQL multi-region cluster' });
    s.addNotes('At full scale each region runs the same containers behind its own load balancer. Aurora DSQL commits synchronously across regions, so two guests on two continents cannot book the same room. Searches are served from a cache and pricing reacts to events.');
  }

  // ---------------------------------------------------------------- 7 Security domains
  {
    const s = content('Full security design across all domains');
    const doms = [
      [I.user, 'Identity & access', 'Least-privilege IAM groups scoped by tags, MFA enforced, no root use, no access keys (GitHub uses OIDC)'],
      [I.net, 'Network security', 'Tiered subnets, security-group chaining, isolated DB, SSH only via Jump Server from team IP'],
      [I.lock, 'Data protection', 'Encryption at rest (EBS, RDS, S3) and in transit (TLS), secrets in Secrets Manager'],
      [I.card, 'PCI-DSS', 'Card numbers tokenised and dropped; only token + last 4 digits stored'],
      [I.file, 'GDPR', 'Right-to-be-forgotten API anonymises the guest and writes an audit record'],
      [I.shield, 'Application & edge', 'Cloudflare WAF, rate limiting, DDoS, bot protection; security headers; input validation'],
      [I.server, 'Host & endpoint', 'IMDSv2 only, minimal AMI, SSM agent, cloudflared agent, containers run as non-root'],
      [I.eye, 'Monitoring & response', 'CloudWatch logs and alarms, Lambda incident alerts, EC2 auto-recover, budget alerts'],
    ];
    doms.forEach(([ic, h, b], i) => {
      const col = i % 2, row = Math.floor(i / 2);
      const x = 0.6 + col * 6.15, y = 1.4 + row * 1.38;
      card(s, x, y, 5.95, 1.22, C.background2, h + ' card');
      dot(s, ic, x + 0.2, y + 0.3, 0.6, C.text2, h + ' icon');
      T(s, h, { x: x + 1.0, y: y + 0.12, w: 4.8, h: 0.35, fontSize: 16, bold: true, color: C.text2 });
      T(s, b, { x: x + 1.0, y: y + 0.47, w: 4.8, h: 0.7, fontSize: 14 });
    });
    s.addNotes('Defence in depth: every lecture domain maps to a concrete control in our build. Hospitality-specific rules are PCI-DSS tokenisation and GDPR erasure.');
  }

  // ---------------------------------------------------------------- 8 Zero trust
  {
    const s = content('Zero-Trust edge with Cloudflare');
    const items = [
      [I.shield, 'WAF', 'Managed ruleset + custom rules block SQL injection, XSS and scanner paths', 'Test: /api/hotels?q=<script> → 403 Blocked'],
      [I.bolt, 'DDoS', 'Always-on HTTP DDoS managed ruleset at the edge', 'Test: DDoS dashboard + rate-limit rule returns 429'],
      [I.robot, 'Bots', 'Bot Fight Mode challenges automated scrapers of our rates', 'Test: Security Events show challenged bots'],
      [I.plug, 'Agents', 'cloudflared tunnel agent: origin has no open inbound port; WARP device agent for staff', 'Test: origin IP refuses direct HTTP'],
      [I.key, 'Access', 'Cloudflare Access policy (email OTP / WARP) in front of admin paths', 'Test: /admin redirects to the Access login'],
      [I.lock, 'Post-quantum TLS', 'Hybrid X25519MLKEM768 key exchange between browser and edge', 'Test: browser security panel shows ML-KEM'],
    ];
    items.forEach(([ic, h, b, t], i) => {
      const col = i % 3, row = Math.floor(i / 3);
      const x = 0.6 + col * 4.1, y = 1.4 + row * 2.75;
      card(s, x, y, 3.8, 2.55, C.background2, h + ' card');
      dot(s, ic, x + 0.25, y + 0.25, 0.6, C.accent1, h + ' icon');
      T(s, h, { x: x + 1.0, y: y + 0.35, w: 2.6, h: 0.4, fontSize: 18, bold: true, color: C.text2 });
      T(s, b, { x: x + 0.25, y: y + 1.0, w: 3.35, h: 0.85, fontSize: 14 });
      T(s, t, { x: x + 0.25, y: y + 1.9, w: 3.35, h: 0.55, fontSize: 12, italic: true, color: C.accent6 });
    });
    s.addNotes('Never trust, always verify: every request is inspected at the edge, the origin is only reachable through the tunnel agent, and staff need identity plus device checks.');
  }

  // ---------------------------------------------------------------- 9 On-prem vs cloud
  {
    const s = content('On-premises versus cloud for a 200-hotel chain');
    const head = (t, fill) => ({ text: t, options: { bold: true, color: 'FFFFFF', fill: { color: fill }, fontSize: 15 } });
    const rows = [
      [head('', HEX.navy), head('On-premises (3 data centres)', HEX.navy), head('AWS + Cloudflare', HEX.navy)],
      ['Upfront cost', 'High CAPEX: servers, storage, network, appliances', 'Near-zero CAPEX, pay-as-you-go OPEX'],
      ['Scaling for peaks', 'Buy for the busiest day, idle the rest of the year', 'Auto scaling in minutes, scale back to save'],
      ['Global latency', 'Only where we build a site', 'Regions + 300+ edge cities'],
      ['Resilience', 'We build DR sites, backups, failover', 'Multi-AZ / multi-region managed services'],
      ['Security & compliance', 'Full control, full responsibility', 'Shared responsibility; PCI-DSS-ready services'],
      ['Main drawbacks', 'Slow procurement, staff-heavy, hardware refresh', 'Vendor lock-in, bill must be watched, data-residency rules'],
    ].map((r, i) => i === 0 ? r : r.map((c, j) => ({ text: c, options: { bold: j === 0, color: j === 0 ? HEX.navy : HEX.ink, fill: { color: i % 2 ? 'FFFFFF' : HEX.light } } })));
    s.addTable(rows, { x: 0.6, y: 1.45, w: 12.1, colW: [2.6, 4.75, 4.75], fontSize: 14, fontFace: THEME.bodyFontFace, border: { type: 'solid', pt: 0.75, color: HEX.grid }, rowH: 0.62, valign: 'middle', margin: [0.06, 0.12, 0.06, 0.12], objectName: 'comparison table' });
    s.addNotes('Cloud wins on elasticity, global reach and resilience. On-premises keeps full control but needs large upfront spending and staff. The risks of cloud are lock-in and bill surprises, which we handle with IaC and budget alerts.');
  }

  // ---------------------------------------------------------------- 10 CAPEX/OPEX
  {
    const s = content('3-year cost: CAPEX versus OPEX');
    s.addChart(pres.charts.BAR, [
      { name: 'CAPEX', labels: ['On-premises', 'AWS cloud'], values: [693000, 20000] },
      { name: '3-year OPEX', labels: ['On-premises', 'AWS cloud'], values: [1040850, 348150] },
    ], {
      x: 0.6, y: 1.35, w: 6.9, h: 5.5, barDir: 'col', barGrouping: 'stacked', chartColors: [HEX.gold, HEX.navy],
      showLegend: true, legendPos: 'b', legendFontSize: 12, legendFontFace: '+mn-lt',
      showValue: true, dataLabelPosition: 'ctr', dataLabelColor: 'FFFFFF', dataLabelFontSize: 11, dataLabelFormatCode: '$#,##0', dataLabelFontFace: '+mn-lt',
      valAxisLabelFormatCode: '$#,##0', valAxisLabelFontSize: 11, catAxisLabelFontSize: 13, valAxisLabelColor: HEX.mute, catAxisLabelColor: HEX.ink,
      valAxisLabelFontFace: '+mn-lt', catAxisLabelFontFace: '+mn-lt',
      valGridLine: { color: HEX.grid, size: 0.5 }, catGridLine: { style: 'none' },
      showTitle: true, title: '3-year total cost of ownership (USD)', titleFontSize: 14, titleColor: HEX.navy, titleFontFace: '+mn-lt',
      objectName: 'TCO chart',
    });
    card(s, 7.8, 1.45, 4.9, 2.0, C.background2, 'saving card');
    T(s, '79% lower', { x: 8.1, y: 1.6, w: 4.4, h: 0.8, fontSize: 40, bold: true, color: C.accent3, fontFace: THEME.headFontFace });
    T(s, '$368,150 in the cloud vs $1,733,850 on-premises over 3 years', { x: 8.1, y: 2.45, w: 4.4, h: 0.8, fontSize: 14 });
    T(s, [
      { text: 'AWS production OPEX: $4,670.83 / month', options: { bullet: true, breakLine: true } },
      { text: 'Biggest lines: Aurora DSQL $2,598, Fargate $703, ElastiCache $480', options: { bullet: true, breakLine: true } },
      { text: 'Prototype lab: $92 / month → about $3 / day, run only on demo days', options: { bullet: true, breakLine: true } },
      { text: 'Rates: AWS Pricing Calculator, us-east-1 on-demand; staff costs included on both sides', options: { bullet: true } },
    ], { x: 7.8, y: 3.7, w: 4.9, h: 3.0, fontSize: 14, paraSpaceAfter: 8 });
    s.addNotes('On-premises CAPEX is $693k for three sites, plus $1.04M of OPEX (colocation, support, three engineers). Cloud has $20k setup, $168k of AWS over three years and one engineer. Full line items are in docs/cost-estimate.md and our AWS Pricing Calculator link.');
  }

  // ---------------------------------------------------------------- 11 Shared responsibility
  {
    const s = content('Shared Responsibility Model for our service models');
    const A = { text: 'AWS', options: { bold: true, color: 'FFFFFF', fill: { color: HEX.gold }, align: 'center' } };
    const U = { text: 'Hotel Group', options: { bold: true, color: 'FFFFFF', fill: { color: HEX.navy }, align: 'center' } };
    const B = { text: 'Shared', options: { bold: true, color: HEX.navy, fill: { color: 'D9E3F2' }, align: 'center' } };
    const h = (t) => ({ text: t, options: { bold: true, color: HEX.navy, fill: { color: HEX.light } } });
    const layer = (t) => ({ text: t, options: { color: HEX.ink } });
    const rows = [
      [h('Layer'), h('IaaS: EC2 web/API/jump'), h('PaaS: RDS, Fargate, DSQL'), h('What we actually do')],
      [layer('Guest data, card tokens, GDPR'), U, U, layer('Tokenise cards, erase on request')],
      [layer('IAM users, roles, MFA'), U, U, layer('Tag-scoped groups, OIDC for CI')],
      [layer('Application code & containers'), U, U, layer('CI tests, non-root images')],
      [layer('Network rules & encryption config'), U, B, layer('Security groups, TLS, KMS')],
      [layer('Guest OS & runtime patching'), U, A, layer('dnf updates on EC2 only')],
      [layer('Database engine & backups'), U, A, layer('RDS patches and snapshots it')],
      [layer('Hypervisor, hosts, data centres'), A, A, layer('Nitro, physical security by AWS')],
    ];
    s.addTable(rows, { x: 0.6, y: 1.45, w: 12.1, colW: [3.7, 2.6, 2.6, 3.2], fontSize: 14, fontFace: THEME.bodyFontFace, border: { type: 'solid', pt: 0.75, color: 'FFFFFF' }, rowH: 0.6, valign: 'middle', margin: [0.05, 0.12, 0.05, 0.12], objectName: 'shared responsibility matrix' });
    T(s, 'Moving from IaaS to PaaS shifts OS patching and database operations to AWS, so the team focuses on data, identity and code.', { x: 0.6, y: 6.45, w: 12.1, h: 0.45, fontSize: 14, italic: true, color: C.accent6 });
    s.addNotes('Security OF the cloud is AWS; security IN the cloud is us. The more managed the service, the more AWS takes. Data, identity and code are always ours.');
  }

  // ---------------------------------------------------------------- 12 Cloud native
  {
    const s = content('Cloud-native design principles in our build');
    const q = [
      [I.sliders, 'Statelessness', 'API containers keep no session or booking state; everything lives in PostgreSQL. Any instance can serve any request, and a replaced container loses nothing.'],
      [I.unlink, 'Loose coupling', 'Client, API and database are separate tiers that talk over HTTP/SQL. Bookings emit events; the pricing engine reacts asynchronously (EventBridge/SQS in production).'],
      [I.expand, 'Horizontal scaling', 'Identical containers behind Nginx today, ECS auto scaling behind ALBs tomorrow. Searches hit a cache; the datastore scales out across regions.'],
      [I.heart, 'Design for failure', 'Docker restart policy, health-checked deploys with automatic rollback, EC2 auto-recover alarm, RDS backups, DB retry on start-up, multi-region failover at the edge.'],
    ];
    q.forEach(([ic, h, b], i) => {
      const x = 0.6 + (i % 2) * 6.15, y = 1.4 + Math.floor(i / 2) * 2.75;
      card(s, x, y, 5.95, 2.55, C.background2, h + ' card');
      dot(s, ic, x + 0.3, y + 0.3, 0.7, C.text2, h + ' icon');
      T(s, h, { x: x + 1.2, y: y + 0.42, w: 4.5, h: 0.45, fontSize: 20, bold: true, color: C.text2 });
      T(s, b, { x: x + 0.3, y: y + 1.15, w: 5.4, h: 1.3, fontSize: 14 });
    });
    s.addNotes('Each principle maps to code we wrote: the stateless API, the event-driven pricing worker, the rollback in deploy-api.sh and the auto-recover alarms in CloudFormation. We proved design for failure by killing the container and rebooting the database.');
  }

  // ---------------------------------------------------------------- 13 Lifecycle
  {
    const s = content('Cloud application lifecycle');
    const st = [
      [I.clip, 'Plan', 'Case analysis, roles, budget, architecture, cost model'],
      [I.code, 'Build', 'Node.js API, client, CloudFormation IaC, Dockerfiles'],
      [I.vial, 'Test', 'GitHub Actions smoke tests against a real PostgreSQL'],
      [I.rocket, 'Deploy', 'OIDC → S3 → SSM Run Command, rollback on failure'],
      [I.chart, 'Monitor', 'CloudWatch dashboard, metric filters, alarms, Lambda alerts'],
      [I.sync, 'Optimize', 'Right-size instances, cache searches, tune pricing rules'],
    ];
    const w = 1.85, gap = 0.2;
    st.forEach(([ic, h, b], i) => {
      const x = 0.6 + i * (w + gap);
      dot(s, ic, x + (w - 0.9) / 2, 1.6, 0.9, i % 2 ? C.accent1 : C.text2, h + ' icon');
      if (i < st.length - 1) s.addShape(pres.shapes.LINE, { x: x + (w + 0.9) / 2 + 0.05, y: 2.05, w: w + gap - 0.9 - 0.1, h: 0, line: { color: C.accent6, width: 1.5, endArrowType: 'triangle' }, objectName: 'flow arrow' });
      T(s, `${i + 1}. ${h}`, { x, y: 2.7, w, h: 0.45, fontSize: 18, bold: true, color: C.text2, align: 'center' });
      T(s, b, { x, y: 3.2, w, h: 1.3, fontSize: 14, align: 'center' });
    });
    card(s, 0.6, 4.75, 12.1, 1.9, C.background2, 'pipeline card');
    T(s, 'Our CI/CD pipeline (GitHub Actions)', { x: 0.9, y: 4.9, w: 11.5, h: 0.4, fontSize: 16, bold: true, color: C.text2 });
    T(s, [
      { text: 'Triggers on every push and pull request; deploys on push to main and on PR merge', options: { bullet: true, breakLine: true } },
      { text: 'Test job: npm ci → syntax check → start API on PostgreSQL 16 → 6 smoke tests (incl. double-booking race) → Docker build', options: { bullet: true, breakLine: true } },
      { text: 'Deploy job: keyless OIDC role → package → S3 → SSM deploy to backend, then frontend → post-deploy smoke test', options: { bullet: true } },
    ], { x: 0.9, y: 5.35, w: 11.5, h: 1.25, fontSize: 14, paraSpaceAfter: 4 });
    s.addNotes('The lifecycle is a loop: monitoring data feeds optimisation, which feeds the next plan. CI/CD makes every change tested before it reaches AWS.');
  }

  // ---------------------------------------------------------------- 14 What we built
  {
    const s = content('Implementation highlights and evidence');
    s.addImage({ path: DIAG + 'client-app-screenshot.png', x: 0.6, y: 1.4, w: 5.4 * 1.2, h: 5.4, objectName: 'client app screenshot', altText: 'GlobalStay client showing availability search, dynamic prices and price change history' });
    const items = [
      ['IAM', '3 tag-scoped groups (Frontend, Backend/DevOps, DBA), MFA, $20 budget alert; allowed and denied tests in CloudShell'],
      ['Architecture', 'Client, Server and Database mock apps; Jump Server is the only admin path to API and RDS'],
      ['CI/CD', 'GitHub Actions: test on push/PR, deploy on merge, smoke tests before and after deploy'],
      ['Zero Trust', 'Cloudflare WAF, DDoS, Bot Fight Mode, Tunnel agent, Access, post-quantum TLS'],
      ['Monitoring', 'Dashboard: requests, 5xx, latency, bookings vs blocked double-bookings; clean-up script proves zero leftovers'],
      ['Bonus', 'S3 room images via VPC endpoint, Lambda incident alerter'],
    ];
    T(s, items.map(([h, b], i) => [
      { text: h + ': ', options: { bold: true, color: HEX.navy } },
      { text: b, options: { breakLine: i < items.length - 1 } },
    ]).flat(), { x: 7.35, y: 1.45, w: 5.35, h: 5.4, fontSize: 15, paraSpaceAfter: 12 });
    s.addNotes('Show the live site if possible. Every step in the Word implementation guide has console and CLI screenshots: IAM allowed and denied, connectivity through the jump server, workflow runs, Cloudflare blocks, the dashboard and the clean-up proof.');
  }

  // ---------------------------------------------------------------- 15 Close
  {
    const s = pres.addSlide({ masterName: 'TITLE_DARK' });
    s.addText('Fast global search, zero double bookings, 79% lower cost', { placeholder: 'title' });
    s.addText('Thank you · Questions?', { placeholder: 'body' });
    dot(s, I.hotel, 0.8, 0.8, 0.9, C.accent1, 'hotel icon');
    T(s, 'Mostafa Lotfy · Shaden Ibrahim · Filopater Nabil', { x: 0.8, y: 6.3, w: 11.7, h: 0.4, fontSize: 15, color: C.background2 });
    s.addNotes('Summarise: secure, cloud-native, keyless CI/CD, proven failure recovery, and a clear cost case.');
  }

  await pres.writeFile({ fileName: OUT });
  await applyTheme(OUT, THEME);
  console.log('wrote', OUT);
})();
