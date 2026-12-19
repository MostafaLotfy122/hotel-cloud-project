const fs = require('fs');
const {
  Document, Packer, Paragraph, TextRun, HeadingLevel, Table, TableRow, TableCell, WidthType, ShadingType,
  AlignmentType, ImageRun, LevelFormat, BorderStyle, Footer, PageNumber, TableOfContents, PageBreak,
} = require('docx');

const DIAG = '/mnt/project-files/hotel-cloud-project/docs/diagrams/';
const NAVY = '13294B', GOLD = 'C8A04A', MUTE = '5B6578', LIGHT = 'EEF2F8', CODEBG = 'F3F5F9', SHOT = 'FFF7E6';
const FONT = 'Calibri';
const W = 9360; // content width (DXA) on Letter with 1" margins

const P = (text, o = {}) => new Paragraph({ spacing: { after: 120 }, ...o, children: Array.isArray(text) ? text : [new TextRun(text)] });
const R = (t, o = {}) => new TextRun({ text: t, ...o });
const B = (t) => new TextRun({ text: t, bold: true });
const H1 = (t) => new Paragraph({ heading: HeadingLevel.HEADING_1, children: [new TextRun(t)] });
const H2 = (t) => new Paragraph({ heading: HeadingLevel.HEADING_2, children: [new TextRun(t)] });
const bullet = (parts, level = 0) => new Paragraph({ numbering: { reference: 'bullets', level }, spacing: { after: 60 }, children: typeof parts === 'string' ? [new TextRun(parts)] : parts });
const num = (parts, ref = 'steps') => new Paragraph({ numbering: { reference: ref, level: 0 }, spacing: { after: 80 }, children: typeof parts === 'string' ? [new TextRun(parts)] : parts });
const code = (lines) => lines.split('\n').map((l, i, a) => new Paragraph({
  shading: { type: ShadingType.CLEAR, color: 'auto', fill: CODEBG },
  spacing: { before: i === 0 ? 60 : 0, after: i === a.length - 1 ? 140 : 0, line: 260 },
  indent: { left: 120, right: 120 },
  children: [new TextRun({ text: l || ' ', font: 'Courier New', size: 17 })],
}));
const shot = (t) => new Paragraph({
  shading: { type: ShadingType.CLEAR, color: 'auto', fill: SHOT },
  border: { top: { style: BorderStyle.DASHED, size: 6, color: GOLD }, bottom: { style: BorderStyle.DASHED, size: 6, color: GOLD }, left: { style: BorderStyle.DASHED, size: 6, color: GOLD }, right: { style: BorderStyle.DASHED, size: 6, color: GOLD } },
  spacing: { before: 80, after: 160 }, indent: { left: 120, right: 120 },
  children: [new TextRun({ text: 'SCREENSHOT  ', bold: true, color: 'A0761C', size: 18 }), new TextRun({ text: t, italics: true, size: 20 })],
});
const img = (file, w, h, alt) => new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 120 }, children: [new ImageRun({ type: 'png', data: fs.readFileSync(DIAG + file), transformation: { width: w, height: h }, altText: { title: alt, description: alt, name: alt } })] });
const caption = (t) => P([R(t, { italics: true, color: MUTE, size: 18 })], { alignment: AlignmentType.CENTER, spacing: { after: 200 } });

function table(header, rows, widths) {
  const cell = (t, i, head, fill) => new TableCell({
    width: { size: widths[i], type: WidthType.DXA },
    shading: { type: ShadingType.CLEAR, color: 'auto', fill: head ? NAVY : fill },
    margins: { top: 60, bottom: 60, left: 100, right: 100 },
    children: [new Paragraph({ children: [new TextRun({ text: t, bold: head || (i === 0), color: head ? 'FFFFFF' : (t === 'ALLOWED' ? '1D7A46' : t === 'DENIED' ? 'B3261E' : '1B2433'), size: 19 })] })],
  });
  return new Table({
    width: { size: W, type: WidthType.DXA }, columnWidths: widths,
    rows: [new TableRow({ tableHeader: true, children: header.map((h, i) => cell(h, i, true)) }),
      ...rows.map((r, ri) => new TableRow({ children: r.map((c, i) => cell(c, i, false, ri % 2 ? 'FFFFFF' : LIGHT)) }))],
  });
}
const gap = () => new Paragraph({ spacing: { after: 120 }, children: [] });

const children = [];
const add = (...x) => x.flat().forEach((e) => children.push(e));

// ---------------------------------------------------------------- Cover
add(
  new Paragraph({ spacing: { before: 1800, after: 120 }, children: [R('ECE4307 Cloud Computing · Final Project', { color: GOLD, bold: true, size: 24 })] }),
  new Paragraph({ heading: HeadingLevel.TITLE, children: [R('Implementation Guide')] }),
  P([R('Case 27 — Global Property Reservation & Dynamic Pricing Engine (International Hotel Group)', { size: 28, color: NAVY })], { spacing: { after: 480 } }),
  table(['Team member', 'Student ID', 'Project role', 'IAM user / group'], [
    ['Mostafa Lotfy', '221004144', 'Frontend developer', 'mostafa.lotfy / hotel-frontend-developers'],
    ['Shaden Ibrahim', '221004600', 'Database administrator', 'shaden.ibrahim / hotel-database-admins'],
    ['Filopater Nabil', '221005930', 'Backend & DevOps', 'filopater.nabil / hotel-backend-devops'],
  ], [2100, 1400, 2200, 3660]),
  gap(),
  P([B('Instructor: '), R('Dr. Khaled Soliman')]),
  P([B('Region: '), R('us-east-1 (N. Virginia)   '), B('Source code: '), R('github.com/<your-account>/hotel-cloud-project')]),
  P([R('How to use this guide: run each step in order. Every gold box marks a screenshot to capture and paste in place of the box. Commands run in AWS CloudShell unless the step says otherwise.', { italics: true, color: MUTE })]),
  new Paragraph({ children: [new PageBreak()] }),
  new TableOfContents('Contents', { hyperlink: true, headingStyleRange: '1-2' }),
  new Paragraph({ children: [new PageBreak()] }),
);

// ---------------------------------------------------------------- 0
add(
  H1('0. What we build and what you need'),
  P('A working prototype of the hotel platform: a web Client (Nginx), a Server (Node.js booking and dynamic-pricing API) and a Database (Amazon RDS PostgreSQL), reached by admins only through a Jump Server, deployed by GitHub Actions and protected by Cloudflare. Everything is created by CloudFormation so it can be rebuilt and deleted in minutes.'),
  img('architecture-prototype.png', 620, 311, 'Prototype architecture'),
  caption('Figure 1 — Prototype architecture (docs/diagrams/architecture-prototype.png)'),
  H2('Repository layout'),
  table(['Path', 'Contents'], [
    ['app/server', 'Booking & pricing API (Express + pg), schema, Dockerfile, smoke tests'],
    ['app/client', 'Single-page client and Nginx config (reverse proxy, security headers, S3 assets)'],
    ['infra/cloudformation', '01 infra · 02 IAM team · 03 GitHub OIDC · 04 budget · 05 Lambda alert (bonus)'],
    ['.github/workflows/ci-cd.yml', 'Test on push/PR, deploy on push to main and on PR merge'],
    ['scripts/', 'deploy, IAM tests, connectivity, load test, failure test, assets upload, clean-up'],
  ], [3000, 6360]),
  gap(),
  H2('Prerequisites'),
  bullet('An AWS account with an admin IAM user that has MFA (never the root user). Root is used once to create this admin and then locked away.'),
  bullet('A GitHub account, and a domain added to a free Cloudflare account (needed for Step 4).'),
  bullet('Your team\'s public IP address (search "what is my IP"); written below as 203.0.113.10/32.'),
);

// ---------------------------------------------------------------- Step 1
add(
  H1('Step 1 — Role-based permissions and least-privilege IAM'),
  H2('1.1 Team roles'),
  P('Each role only reaches the resources it owns. Policies match the Role and Project tags on every resource, so a new server is covered automatically by tagging it.'),
  table(['Role', 'Can do', 'Cannot do'], [
    ['Frontend (Mostafa)', 'Start/stop/reboot and open a Session Manager shell on Role=frontend servers; read/write the website assets bucket; read /hotel/web logs', 'Touch the API server, Jump Server, database, secrets or release artifacts'],
    ['Backend & DevOps (Filopater)', 'Operate Role=backend servers; read release artifacts; read /hotel/api logs; view SSM deployments; use hotel-* Lambda', 'Touch the web server, database, secrets, assets bucket'],
    ['DBA (Shaden)', 'Operate the Jump Server; read the DB master secret; reboot, snapshot, start/stop the reservations DB; read RDS logs', 'Touch web or API servers, buckets, application logs'],
    ['Everyone', 'Change own password, set up MFA, read-only console inventory, CloudShell', 'Anything at all without MFA; any IAM changes'],
  ], [2200, 4100, 3060]),
  gap(),
  H2('1.2 Budget alert (do this first)'),
  ...code(`aws cloudformation deploy --stack-name hotel-budget \\
  --template-file infra/cloudformation/04-budget.yaml \\
  --parameter-overrides MonthlyLimitUsd=20 AlertEmail=team@example.com`),
  P('Emails arrive at 50% and 80% of actual spend and when the forecast passes 100%.'),
  shot('Billing and Cost Management → Budgets → hotel-project-monthly showing the $20 limit and three alert thresholds.'),
  H2('1.3 Create the IAM groups and users'),
  P('The IAM policies point at the real bucket and database ARNs, so run this right after Step 2.1 has created the infrastructure stack.'),
  ...code(`aws cloudformation deploy --stack-name hotel-iam-team \\
  --template-file infra/cloudformation/02-iam-team.yaml \\
  --capabilities CAPABILITY_NAMED_IAM \\
  --parameter-overrides InitialPassword='<temporary-strong-password>'`),
  bullet('Each member signs in at the ConsoleSignInUrl output, sets a new password and registers an MFA device, then signs out and back in with MFA.'),
  bullet('No access keys are created for anyone. Tests use CloudShell, which uses the console session.'),
  shot('IAM → User groups: the three hotel-* groups with one member each; one group\'s Permissions tab.'),
  H2('1.4 Verify permitted and denied access'),
  P('Signed in as each member, open CloudShell, upload scripts/iam-tests.sh and run it with that member\'s role. EC2 checks use --dry-run, so nothing is rebooted.'),
  ...code(`bash iam-tests.sh frontend     # as mostafa.lotfy
bash iam-tests.sh backend      # as filopater.nabil
bash iam-tests.sh dba          # as shaden.ibrahim`),
  P('Expected results:'),
  table(['Check', 'frontend', 'backend', 'dba'], [
    ['Reboot WEB server', 'ALLOWED', 'DENIED', 'DENIED'],
    ['Reboot API server', 'DENIED', 'ALLOWED', 'DENIED'],
    ['Reboot JUMP server', 'DENIED', 'DENIED', 'ALLOWED'],
    ['List website assets bucket', 'ALLOWED', 'DENIED', 'DENIED'],
    ['List release artifacts bucket', 'DENIED', 'ALLOWED', 'DENIED'],
    ['Read DB master secret', 'DENIED', 'DENIED', 'ALLOWED'],
    ['Create DB snapshot', 'DENIED', 'DENIED', 'ALLOWED'],
    ['Read web logs', 'ALLOWED', 'DENIED', 'DENIED'],
    ['Read API logs', 'DENIED', 'ALLOWED', 'DENIED'],
    ['Create an IAM user', 'DENIED', 'DENIED', 'DENIED'],
  ], [3960, 1800, 1800, 1800]),
  gap(),
  shot('CloudShell output of iam-tests.sh for each of the three users (three screenshots).'),
  shot('Console as mostafa.lotfy: EC2 → hotel-api-server → Instance state → Stop shows "You are not authorized to perform this operation".'),
  shot('Console as shaden.ibrahim: Session Manager → Start session on hotel-jump-server succeeds.'),
);

// ---------------------------------------------------------------- Step 2
add(
  H1('Step 2 — Cloud architecture and mock applications'),
  H2('2.1 Deploy the infrastructure'),
  num('EC2 → Key pairs → Create key pair named hotel-key (.pem). Keep it private; it only opens the Jump Server.'),
  num('Run the stack (takes about 10–12 minutes, mostly RDS):'),
  ...code(`aws cloudformation deploy --stack-name hotel-infra \\
  --template-file infra/cloudformation/01-hotel-infra.yaml \\
  --capabilities CAPABILITY_NAMED_IAM \\
  --parameter-overrides KeyName=hotel-key AdminCidr=203.0.113.10/32 \\
      AlertEmail=team@example.com

aws cloudformation describe-stacks --stack-name hotel-infra \\
  --query "Stacks[0].Outputs" --output table`),
  num('Confirm the SNS subscription email so alarms can reach you.'),
  P('What the template creates:'),
  table(['Layer', 'Resources'], [
    ['Network', 'VPC 10.0.0.0/16 in 2 AZs; public, private-app and isolated-DB subnets; IGW; NAT gateway; S3 gateway endpoint; 4 chained security groups'],
    ['Client', 'hotel-web-server (t3.micro, public subnet, Role=frontend) running the Nginx container'],
    ['Server', 'hotel-api-server (t3.micro, private subnet, Role=backend) running the Node.js API container'],
    ['Database', 'hotel-reservations-db: RDS PostgreSQL, encrypted, not public, password generated into Secrets Manager'],
    ['Jump Server', 'hotel-jump-server (t3.micro, public subnet, SSH only from AdminCidr, Role=jump)'],
    ['Hardening', 'IMDSv2-only launch template, encrypted gp3 volumes, one least-privilege instance role per tier'],
    ['Storage & secrets', 'Artifacts and assets buckets (private, encrypted); admin, token and OTA-partner keys in Secrets Manager'],
    ['Monitoring', 'Log groups /hotel/api and /hotel/web, 6 metric filters, dashboard, 5 alarms (incl. EC2 auto-recover), SNS topic'],
  ], [2000, 7360]),
  gap(),
  shot('CloudFormation → hotel-infra → Resources tab, status CREATE_COMPLETE.'),
  shot('VPC → Resource map showing the subnets, route tables, IGW, NAT gateway and S3 endpoint.'),
  shot('EC2 → Instances: the three servers with their Role tags; RDS → Databases: hotel-reservations-db "Available", Publicly accessible = No.'),
  H2('2.2 Deploy the mock applications'),
  P('The applications are deployed by the pipeline in Step 3. Run it once now (GitHub → Actions → CI-CD → Run workflow) so the servers have the Client, Server and Database schema. The API creates the tables and sample data (3 hotels, 18 rooms) on first start.'),
  H2('2.3 Verify connectivity through the Jump Server'),
  P('From your laptop (Linux/macOS terminal or Windows PowerShell with OpenSSH):'),
  ...code(`# ~/.ssh/config
Host hotel-jump
  HostName <JumpPublicIp>
  User ec2-user
  IdentityFile ~/hotel-key.pem
Host hotel-api
  HostName <ApiPrivateIp>
  User ec2-user
  IdentityFile ~/hotel-key.pem
  ProxyJump hotel-jump

ssh hotel-jump                      # works: team IP is allowed
ssh hotel-api 'docker ps'           # works only through the Jump Server`),
  P('On the Jump Server, run scripts/verify-connectivity.sh. Expected output (shortened):'),
  ...code(`== Jump -> API (10.0.11.x:3000)
Connection to 10.0.11.x 3000 port [tcp/hbci] succeeded!
{"status":"ok","db":"up","version":"a1b2c3d","host":"..."}
== Jump -> DB  (hotel-reservations-db....rds.amazonaws.com:5432)
Connection to ... 5432 port [tcp/postgresql] succeeded!
        name        | rooms
 Nile Grand Hotel   |     6
 Marina Bay Resort  |     6
 Rive Gauche Palace |     6
      conname
 no_double_booking`),
  P('Negative checks (these must fail):'),
  ...code(`ssh -i hotel-key.pem ec2-user@<WebPublicIp>      # times out: web allows SSH only from the Jump SG
curl --max-time 5 http://<ApiPrivateIp>:3000/health  # from laptop: no route, private subnet
psql -h <DbEndpoint> -U hoteladmin hotel            # from laptop: times out, DB is isolated`),
  shot('Terminal: ssh hotel-jump, verify-connectivity.sh output, and the three failing negative checks.'),
  shot('Browser at the WebUrl output: the GlobalStay page with "API ok · DB up", a search result and a confirmed booking.'),
  img('client-app-screenshot.png', 430, 358, 'Client application'),
  caption('Figure 2 — The Client mock app (search, dynamic prices, loyalty, pricing history)'),
  H2('2.4 Double-booking protection (case requirement)'),
  P('The Central Reservation Datastore uses a PostgreSQL EXCLUDE constraint: two confirmed bookings for the same room can never have overlapping dates. Prove it from the Jump Server with two booking requests sent at the same time:'),
  ...code(`API=http://<ApiPrivateIp>:3000
BODY='{"room_id":1,"check_in":"2027-02-10","check_out":"2027-02-12","card_number":"4242424242424242","guest":{"full_name":"Race Test","email":"race@example.com"}}'
curl -s -o /dev/null -w "%{http_code}\\n" -H 'content-type: application/json' -d "$BODY" $API/api/bookings &
curl -s -o /dev/null -w "%{http_code}\\n" -H 'content-type: application/json' -d "$BODY" $API/api/bookings &
wait        # prints 201 and 409: one booking wins, the other is refused`),
  shot('Terminal showing 201 and 409, and psql "SELECT id, room_id, check_in, check_out FROM bookings;" with only one row for that stay.'),
);

// ---------------------------------------------------------------- Step 3
add(
  H1('Step 3 — CI/CD deployment with GitHub Actions'),
  H2('3.1 Keyless access from GitHub to AWS (OIDC)'),
  P('GitHub gets short-lived credentials through OpenID Connect. There are no AWS keys stored in GitHub, and only the production environment of our repository can assume the deploy role. The role can only upload releases and send SSM commands to servers tagged Project=hotel.'),
  ...code(`aws cloudformation deploy --stack-name hotel-github-oidc \\
  --template-file infra/cloudformation/03-github-oidc.yaml \\
  --capabilities CAPABILITY_NAMED_IAM \\
  --parameter-overrides GitHubRepo=<your-account>/hotel-cloud-project`),
  num('Push the project to a new GitHub repository.', 'gh'),
  num('Settings → Environments → New environment "production" (optionally add required reviewers).', 'gh'),
  num('Settings → Secrets and variables → Actions → Variables: AWS_DEPLOY_ROLE_ARN = DeployRoleArn output; PUBLIC_URL = https://hotel.<your-domain> after Step 4.', 'gh'),
  shot('GitHub repository Settings → Environments → production, and the Actions variables page (values visible, no secrets).'),
  H2('3.2 How the pipeline works'),
  table(['Job', 'Runs on', 'What it does'], [
    ['test', 'Every push, every PR (opened, updated, merged)', 'npm ci → syntax check → start API against a PostgreSQL 16 service container → 6 smoke tests → Docker build'],
    ['deploy', 'Push to main, merged PR, manual run (needs test to pass)', 'OIDC login → package → upload to S3 → SSM deploy to backend (rollback on failed health check) → SSM deploy to frontend → smoke test on the server through Nginx → public smoke test via Cloudflare'],
  ], [1400, 2800, 5160]),
  gap(),
  P('Smoke-test results from our run (same tests run in GitHub Actions):'),
  ...code(fs.readFileSync('/tmp/smoke.txt', 'utf8').trim()),
  H2('3.3 Trigger on push and on PR merge'),
  ...code(`git checkout -b feature/summer-pricing
# e.g. change the seasonal boost in app/server/src/pricing.js
git commit -am "Raise summer seasonal boost" && git push -u origin feature/summer-pricing
# open a Pull Request -> test job runs; merge it -> test + deploy run`),
  shot('Actions tab: a run triggered by "push" and a run triggered by the merged "pull_request", both green.'),
  shot('A deploy run expanded: the SSM deploy logs ("API <sha> deployed", "Web <sha> deployed") and the smoke-test step with 6 passing tests.'),
  shot('The site footer now shows the new version (short commit SHA).'),
);

// ---------------------------------------------------------------- Step 4
add(
  H1('Step 4 — Zero-Trust protections on Cloudflare'),
  H2('4.1 Agent-based connection: Cloudflare Tunnel'),
  num('Cloudflare Zero Trust → Networks → Tunnels → Create tunnel (cloudflared) named hotel-web. Copy the tunnel token.', 'cf'),
  num('Store the token where only the web server role can read it:', 'cf'),
  ...code(`aws ssm put-parameter --name /hotel/cloudflare/tunnel-token --type SecureString --value '<token>'`),
  num('Re-run the pipeline. deploy-web.sh starts the cloudflared agent container on the web server.', 'cf'),
  num('In the tunnel, add Public hostname hotel.<your-domain> → Service HTTP → localhost:80.', 'cf'),
  num('Close the origin: update the stack with WebIngressCidr=10.0.0.0/16 so nothing on the internet can reach port 80 directly; traffic now only arrives through the outbound-only tunnel.', 'cf'),
  shot('Zero Trust → Tunnels: hotel-web status HEALTHY with the connector listed; EC2 security group hotel-web-sg showing no public port 80.'),
  shot('curl --max-time 5 http://<WebPublicIp> from your laptop timing out, while https://hotel.<your-domain> loads.'),
  H2('4.2 WAF rules'),
  P('Security → WAF. Enable the Cloudflare Free Managed Ruleset, then add custom rules:'),
  table(['Rule', 'Expression', 'Action'], [
    ['Block injection probes', '(lower(http.request.uri.query) contains "<script") or (lower(http.request.uri.query) contains "union select") or (http.request.uri.path contains "/.env") or (http.request.uri.path contains "wp-admin")', 'Block'],
    ['Protect admin APIs', '(http.request.method eq "DELETE") or (http.request.uri.path eq "/api/events/competitor")', 'Managed Challenge (or Block if ip.src not in team IP)'],
    ['Allow trusted CI smoke test', 'any(http.request.headers["x-smoke-token"][*] eq "<SMOKE_TOKEN>")', 'Skip (custom rules + rate limiting)'],
  ], [2000, 5560, 1800]),
  gap(),
  P('Rate limiting rule: URI path starts with /api/ → 30 requests per 10 seconds per IP → Block for 10 seconds.'),
  ...code(`curl -s -o /dev/null -w "%{http_code}\\n" "https://hotel.<domain>/api/hotels?q=<script>alert(1)</script>"   # 403
curl -s -o /dev/null -w "%{http_code}\\n" "https://hotel.<domain>/.env"                                    # 403
for i in $(seq 1 50); do curl -s -o /dev/null -w "%{http_code} " https://hotel.<domain>/api/hotels; done  # 200 ... then 429`),
  shot('The 403 Cloudflare block page, the 429 responses, and Security → Events showing the matching rules and Ray IDs.'),
  H2('4.3 DDoS and bot protection'),
  bullet('Security → DDoS: the HTTP DDoS attack protection managed ruleset is always on; set its sensitivity to High.'),
  bullet('Security → Bots: turn on Bot Fight Mode. Security → Settings: Browser Integrity Check on.'),
  bullet('SSL/TLS: Full mode, Always Use HTTPS, minimum TLS 1.2, HSTS enabled.'),
  shot('DDoS managed ruleset page and Bots page showing both protections enabled; Security → Analytics showing mitigated requests during the load test.'),
  H2('4.4 Cloudflare Access and device agent'),
  bullet('Zero Trust → Access → Applications → Self-hosted: hotel.<domain>/admin* and the GDPR/pricing admin paths. Policy: allow emails of the three team members, one-time PIN login; optionally require the WARP client (device posture).'),
  bullet('Install the Cloudflare WARP client on one team laptop and enrol it in the Zero Trust organisation.'),
  shot('Opening https://hotel.<domain>/admin redirects to the Cloudflare Access login; Zero Trust → My Team → Devices lists the enrolled WARP device.'),
  H2('4.5 Post-quantum TLS (bonus)'),
  P('Cloudflare negotiates the hybrid post-quantum key agreement X25519MLKEM768 with modern browsers by default. In Chrome open DevTools → Security for the site: the connection shows X25519MLKEM768.'),
  shot('Chrome DevTools Security panel showing the X25519MLKEM768 key exchange for hotel.<domain>.'),
);

// ---------------------------------------------------------------- Step 5
add(
  H1('Step 5 — Monitoring, failure recovery and clean-up'),
  H2('5.1 Safe test traffic and metrics'),
  ...code(`bash scripts/load-test.sh https://hotel.<domain>
# 200 searches, 10 bookings + 10 deliberate double-bookings (expect 201 then 409), 20 x 404`),
  P('Open CloudWatch → Dashboards → hotel-reservations. It shows requests, 4xx/5xx, API latency (average and p95), bookings versus double-bookings blocked, EC2 and RDS CPU, and the latest API events.'),
  shot('The hotel-reservations dashboard after the load test (all widgets populated).'),
  P('CloudWatch Logs Insights on /hotel/api:'),
  ...code(`fields @timestamp, event, path, status, ms
| filter event in ["booking_created","booking_conflict","price_updated"]
| sort @timestamp desc | limit 30`),
  shot('Logs Insights results showing booking_created, booking_conflict and price_updated events.'),
  H2('5.2 Alarm and alert test'),
  ...code(`aws cloudwatch set-alarm-state --alarm-name hotel-web-5xx \\
  --state-value ALARM --state-reason "Planned alert test"`),
  shot('The alarm in ALARM state and the email received (formatted by the Lambda alerter if the bonus stack is deployed).'),
  H2('5.3 Failure-recovery evidence (design for failure)'),
  ...code(`bash scripts/failure-test.sh https://hotel.<domain>
# 1. kills the API container -> a few 502s, Docker restarts it in seconds -> 200
# 2. reboots RDS -> /health shows "degraded" (503) -> "ok" again without any manual action`),
  P('Also covered: deploy-api.sh rolls back to the previous version when a new release fails its health check, and the auto-recover alarms move an instance to healthy hardware if AWS detects a host failure.'),
  shot('Terminal timeline of failure-test.sh showing the outage and automatic recovery for both tests.'),
  H2('5.4 Clean-up and proof'),
  ...code(`bash scripts/cleanup.sh
# empties both buckets, deletes the alert-lambda, oidc, iam-team and infra stacks,
# deletes test snapshots, then lists remaining EC2, RDS, NAT, EIP, S3, stacks and tagged resources`),
  P('Also delete the Cloudflare tunnel and DNS record, the hotel-key key pair and the /hotel/cloudflare/tunnel-token parameter. Keep the budget until the final bill closes.'),
  shot('cleanup.sh "PROOF OF CLEAN-UP" section with every list empty; CloudFormation console with the stacks in DELETE_COMPLETE; Billing showing spend under the budget.'),
);

// ---------------------------------------------------------------- Bonus
add(
  H1('Bonus'),
  H2('Lambda + S3'),
  bullet([B('S3 website assets: '), R('room photos live in the private assets bucket. Its policy only allows reads through our VPC endpoint, and Nginx serves them at /assets/. Upload with scripts/upload-assets.sh <folder>.')]),
  bullet([B('Lambda alerting: '), R('05-bonus-alert-lambda.yaml routes every hotel-* alarm state change through EventBridge to a Python Lambda that sends a readable incident email via SNS.')]),
  ...code(`aws cloudformation deploy --stack-name hotel-alert-lambda \\
  --template-file infra/cloudformation/05-bonus-alert-lambda.yaml --capabilities CAPABILITY_IAM`),
  shot('Room images visible in the search results; Lambda monitoring tab showing invocations; the formatted alert email.'),
  H2('Post-quantum'),
  P('See 4.5: hybrid ML-KEM key exchange at the Cloudflare edge for every visitor.'),
);

// ---------------------------------------------------------------- Appendix
add(
  H1('Appendix — Troubleshooting'),
  table(['Symptom', 'Fix'], [
    ['Deploy job: "Not authorized to perform sts:AssumeRoleWithWebIdentity"', 'GitHubRepo parameter must match owner/repo exactly and the job must use environment: production.'],
    ['SSM command stays Pending', 'Instance not yet registered with SSM (wait 2–3 minutes after boot) or the NAT route is missing.'],
    ['API health shows db "down"', 'Check /hotel/api logs; the RDS-managed password rotates every 7 days, re-run the pipeline to refresh it.'],
    ['Public smoke test challenged by Cloudflare', 'Expected with Bot Fight Mode; the on-server smoke test is the gate, the public one is informational.'],
    ['AWS Academy Learner Lab', 'Cannot create IAM users/roles: set ExistingInstanceProfile=LabInstanceProfile and document Step 1 with screenshots of the policies instead.'],
  ], [3600, 5760]),
);

const doc = new Document({
  creator: 'Mostafa Lotfy, Shaden Ibrahim, Filopater Nabil',
  title: 'Case 27 Implementation Guide',
  features: { updateFields: true },
  styles: {
    default: { document: { run: { font: FONT, size: 22 } } },
    paragraphStyles: [
      { id: 'Title', name: 'Title', basedOn: 'Normal', run: { font: 'Cambria', size: 56, bold: true, color: NAVY }, paragraph: { spacing: { before: 0, after: 160 }, keepNext: true } },
      { id: 'Heading1', name: 'Heading 1', basedOn: 'Normal', next: 'Normal', quickFormat: true, run: { font: 'Cambria', size: 32, bold: true, color: NAVY }, paragraph: { spacing: { before: 360, after: 140 }, keepNext: true, outlineLevel: 0 } },
      { id: 'Heading2', name: 'Heading 2', basedOn: 'Normal', next: 'Normal', quickFormat: true, run: { font: 'Cambria', size: 25, bold: true, color: '2E6FBF' }, paragraph: { spacing: { before: 240, after: 100 }, keepNext: true, outlineLevel: 1 } },
    ],
  },
  numbering: {
    config: [
      { reference: 'bullets', levels: [{ level: 0, format: LevelFormat.BULLET, text: '•', alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 540, hanging: 270 } } } }] },
      ...['steps', 'gh', 'cf'].map((r) => ({ reference: r, levels: [{ level: 0, format: LevelFormat.DECIMAL, text: '%1.', alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 540, hanging: 300 } } } }] })),
    ],
  },
  sections: [{
    properties: { page: { size: { width: 12240, height: 15840 }, margin: { top: 1440, bottom: 1440, left: 1440, right: 1440 } } },
    footers: { default: new Footer({ children: [new Paragraph({ alignment: AlignmentType.RIGHT, children: [R('Case 27 Implementation Guide · page ', { size: 16, color: MUTE }), new TextRun({ children: [PageNumber.CURRENT], size: 16, color: MUTE })] })] }) },
    children,
  }],
});

Packer.toBuffer(doc).then((b) => { fs.writeFileSync(process.argv[2] || 'guide.docx', b); console.log('ok'); });
