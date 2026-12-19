# Cost estimate — Case 27 (us-east-1 on-demand list prices, December 2026)

Enter each line in the AWS Pricing Calculator (https://calculator.aws/), then paste the
calculator's shared link and its exact totals into slide 10 and this file. Prices below are
the published us-east-1 on-demand rates used to build the estimate; the calculator is the
source of truth required by the brief.

## A. Prototype actually built (per month, if left running 24/7)

| Resource | Calculation | USD / month |
|---|---|---|
| EC2 t3.micro × 3 (web, API, jump) | 3 × $0.0104/h × 730 h | 22.78 |
| RDS PostgreSQL db.t3.micro, Single-AZ | $0.018/h × 730 h | 13.14 |
| RDS gp3 storage 20 GB | 20 × $0.115 | 2.30 |
| EBS gp3 10 GB × 3 | 30 × $0.08 | 2.40 |
| NAT Gateway | $0.045/h × 730 h + 10 GB × $0.045 | 33.30 |
| Public IPv4 addresses × 4 | 4 × $0.005/h × 730 h | 14.60 |
| Secrets Manager × 4 secrets | 4 × $0.40 | 1.60 |
| CloudWatch (mostly free tier) | logs, 6 metric filters, 5 alarms | 1.50 |
| S3 + data transfer | < 1 GB | 0.50 |
| **Total** | | **≈ 92.12 / month ≈ $3.03 / day** |

The lab runs only on demo days (≈ 5 days ≈ $15), inside the $20 monthly budget alert.

## B. Production target (3 regions, 200 hotels) — monthly OPEX

| Resource | Assumption | USD / month |
|---|---|---|
| ECS Fargate API tasks | 18 tasks × (1 vCPU × $0.04048 + 2 GB × $0.004445) × 730 h | 648.72 |
| ECS Fargate pricing workers | 3 tasks × 0.5 vCPU / 1 GB | 54.06 |
| Application Load Balancers × 3 | $0.0225/h + 10 LCU × $0.008/h | 224.48 |
| Aurora DSQL compute | 300 M DPU × $8 per 1 M DPU | 2,400.00 |
| Aurora DSQL storage | 200 GB × 3 regions × $0.33 | 198.00 |
| ElastiCache cache.r7g.large × 3 | 3 × $0.219/h × 730 h | 479.61 |
| NAT Gateways × 3 | $0.045/h + 500 GB × $0.045 each | 166.05 |
| CloudWatch | 300 GB logs × $0.50 + metrics/alarms | 180.00 |
| Data transfer out | 1,948 GB × $0.09 (first 100 GB free) | 175.32 |
| EventBridge + SQS | 50 M events | 50.00 |
| S3 assets | 100 GB + requests | 5.00 |
| Secrets Manager + KMS | | 7.00 |
| AWS Backup | | 50.00 |
| Jump host t3.micro (SSM) | | 7.59 |
| Cloudflare Pro plan | | 25.00 |
| **Total** | | **4,670.83 / month → 168,150 over 3 years** |

## C. 3-year comparison

| | On-premises (3 data-centre sites) | AWS cloud |
|---|---|---|
| CAPEX (year 0) | Servers 3 × 8 × $12,000 = 288,000; storage arrays 3 × 40,000 = 120,000; network, firewalls, load balancers 3 × 35,000 = 105,000; DDoS/WAF appliances 3 × 20,000 = 60,000; virtualisation & DB licences 90,000; installation 30,000 → **693,000** | Migration & setup **20,000** |
| OPEX (3 years) | Colocation, power, cooling 3 × 2,500 × 36 = 270,000; hardware support 15 %/yr × 513,000 × 3 = 230,850; 3 ops engineers × 60,000 × 3 = 540,000 → **1,040,850** | AWS 168,150 + 1 cloud engineer × 60,000 × 3 = 180,000 → **348,150** |
| **3-year total** | **1,733,850** | **368,150** (≈ 79 % lower) |

On-premises figures are planning assumptions (vendor quotes vary); replace them with your own sources if your instructor asks.
